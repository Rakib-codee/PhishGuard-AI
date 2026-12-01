"""Dataset collection, cleaning, deduplication, and domain-grouped splitting (Milestone 2).

Sources
-------
- Phishing URLs: Phishing.Database active phishing links feed (MIT-licensed
  community aggregation; https://github.com/mitchellkrogza/Phishing.Database).
- Legitimate URLs: Tranco top-1M domain list (research-grade ranking,
  https://tranco-list.eu), expanded to canonical https:// URLs.

Optional sources (PhishTank, OpenPhish, UCI) require API keys or manual
downloads and can be dropped into ``ml/datasets/raw/`` — every ``*.txt`` /
``*.csv`` in the phishing/legitimate raw folders is ingested automatically.

Cleaning pipeline
-----------------
1. Strict normalization/validation via the backend URL sanitizer
   (training/inference parity with live scans).
2. Exact-duplicate removal on normalized URLs.
3. Balanced class sampling capped per class.

Split strategy
--------------
Domain-grouped split: all URLs sharing a registered domain are assigned to a
single split (80% train / 20% test by domain), so the held-out test set
contains only domains the model has never seen. This prevents leakage from
near-duplicate phishing kits hosted under one domain.

Usage:  python ml/training/prepare_dataset.py [--limit 12000]
Run from the repository root with the backend virtualenv active.
"""

from __future__ import annotations

import argparse
import io
import json
import random
import sys
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.ml.features import registered_domain  # noqa: E402
from app.security.url_sanitizer import (  # noqa: E402
    URLValidationError,
    normalize_url,
)

RAW_DIR = REPO_ROOT / "ml" / "datasets" / "raw"
CLEANED_DIR = REPO_ROOT / "ml" / "datasets" / "cleaned"
TRAIN_DIR = REPO_ROOT / "ml" / "datasets" / "train"
TEST_DIR = REPO_ROOT / "ml" / "datasets" / "test"

PHISHING_FEED_URL = (
    "https://raw.githubusercontent.com/mitchellkrogza/"
    "Phishing.Database/master/phishing-links-ACTIVE.txt"
)
PHISHING_FEED_PATH = RAW_DIR / "phishing_database_active.txt"
TRANCO_URL = "https://tranco-list.eu/top-1m.csv.zip"
TRANCO_PATH = RAW_DIR / "tranco_top-1m.csv.zip"

TEST_FRACTION = 0.20
RANDOM_SEED = 42


def download_file(url: str, destination: Path, *, force: bool = False) -> bool:
    """Download a URL to disk with a timeout; skip if already present."""
    if destination.exists() and not force:
        print(f"[skip] Using cached {destination.name}")
        return True
    print(f"[download] {url}")
    request = urllib.request.Request(url, headers={"User-Agent": "PhishGuardAI/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            destination.write_bytes(response.read())
    except Exception as exc:  # noqa: BLE001 - report and continue gracefully
        print(f"[error] Download failed for {url}: {exc}")
        return False
    print(f"[ok] Saved {destination.name} ({destination.stat().st_size} bytes)")
    return True


def load_phishing_urls(limit: int) -> list[str]:
    """Load phishing URLs from the downloaded feed plus any extra raw files."""
    urls: list[str] = []
    if PHISHING_FEED_PATH.exists():
        urls.extend(
            line.strip()
            for line in PHISHING_FEED_PATH.read_text(
                encoding="utf-8", errors="ignore"
            ).splitlines()
            if line.strip() and not line.startswith("#")
        )
    extra_dir = RAW_DIR / "phishing"
    if extra_dir.exists():
        for extra in sorted(extra_dir.glob("*.txt")):
            urls.extend(
                line.strip()
                for line in extra.read_text(
                    encoding="utf-8", errors="ignore"
                ).splitlines()
                if line.strip() and not line.startswith("#")
            )
    return urls[:limit]


def load_legitimate_urls(limit: int) -> list[str]:
    """Load legitimate URLs from Tranco plus any extra raw domain lists.

    Tranco entries are bare ranked domains. Emitting only ``https://domain/``
    roots would make the legitimate class trivially separable (short HTTPS
    URLs with empty paths), so domains are expanded deterministically with
    common benign paths and query strings to give the class realistic
    structural diversity.
    """
    rng = random.Random(RANDOM_SEED)
    benign_paths = [
        "/about", "/contact", "/products", "/blog", "/news", "/help",
        "/pricing", "/docs", "/careers", "/privacy-policy", "/terms",
        "/support", "/articles/getting-started", "/shop/category",
        "/services/consulting", "/company/team", "/resources/whitepapers",
        "/community/forum", "/events/upcoming", "/press/releases",
    ]
    benign_queries = [
        "?page=2", "?lang=en", "?ref=homepage", "?sort=newest",
        "?category=technology", "?utm_source=newsletter", "?view=list",
    ]

    domains: list[str] = []
    if TRANCO_PATH.exists():
        with zipfile.ZipFile(TRANCO_PATH) as archive:
            csv_name = next(
                name for name in archive.namelist() if name.endswith(".csv")
            )
            with archive.open(csv_name) as handle:
                frame = pd.read_csv(
                    io.TextIOWrapper(handle, encoding="utf-8"),
                    header=None,
                    names=["rank", "domain"],
                    nrows=limit * 2,
                )
        domains.extend(frame["domain"].tolist())

    urls: list[str] = []
    for domain in domains:
        if len(urls) >= limit:
            break
        roll = rng.random()
        if roll < 0.40:
            urls.append(f"https://{domain}/")
        elif roll < 0.75:
            urls.append(f"https://{domain}{rng.choice(benign_paths)}")
        elif roll < 0.90:
            urls.append(
                f"https://{domain}{rng.choice(benign_paths)}{rng.choice(benign_queries)}"
            )
        else:
            # A slice of legitimate traffic is plain HTTP (redirects to HTTPS).
            urls.append(f"http://{domain}{rng.choice(benign_paths)}")

    extra_dir = RAW_DIR / "legitimate"
    if extra_dir.exists():
        for extra in sorted(extra_dir.glob("*.txt")):
            for line in extra.read_text(
                encoding="utf-8", errors="ignore"
            ).splitlines():
                line = line.strip()
                if line and not line.startswith("#"):
                    urls.append(
                        line if "://" in line else f"https://{line}/"
                    )
    return urls[:limit]


def clean_and_label(urls: list[str], label: int) -> pd.DataFrame:
    """Normalize, validate, and label raw URLs; drop invalid entries."""
    records: list[dict[str, object]] = []
    seen: set[str] = set()
    dropped = 0
    for raw in urls:
        try:
            normalized = normalize_url(raw)
        except URLValidationError:
            dropped += 1
            continue
        if normalized in seen:
            dropped += 1
            continue
        seen.add(normalized)
        records.append(
            {
                "url": normalized,
                "label": label,
                "domain": registered_domain(normalized),
            }
        )
    print(
        f"[clean] label={label}: kept {len(records)}, dropped {dropped} "
        "(invalid or duplicate)"
    )
    return pd.DataFrame.from_records(records)


def domain_grouped_split(
    frame: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Split by registered domain so no domain spans train and test."""
    rng = random.Random(RANDOM_SEED)
    domains = frame[["domain", "label"]].drop_duplicates()
    by_label: dict[int, list[str]] = {0: [], 1: []}
    for row in domains.itertuples(index=False):
        by_label[int(row.label)].append(str(row.domain))

    test_domains: set[str] = set()
    for label, label_domains in by_label.items():
        rng.shuffle(label_domains)
        target = int(len(frame[frame["label"] == label]) * TEST_FRACTION)
        count = 0
        for domain in label_domains:
            if count >= target:
                break
            domain_rows = len(
                frame[(frame["domain"] == domain) & (frame["label"] == label)]
            )
            test_domains.add(domain)
            count += domain_rows

    test_mask = frame["domain"].isin(test_domains)
    train_frame = frame[~test_mask].reset_index(drop=True)
    test_frame = frame[test_mask].reset_index(drop=True)

    # Guard against leakage: intersection of domains must be empty.
    overlap = set(train_frame["domain"]) & set(test_frame["domain"])
    if overlap:
        raise RuntimeError(f"Domain leakage detected across splits: {overlap}")
    return train_frame, test_frame


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--limit",
        type=int,
        default=12000,
        help="Maximum URLs per class after download (default: 12000).",
    )
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Skip downloads and use only cached raw files.",
    )
    args = parser.parse_args()

    for directory in (RAW_DIR, CLEANED_DIR, TRAIN_DIR, TEST_DIR):
        directory.mkdir(parents=True, exist_ok=True)

    if not args.offline:
        phishing_ok = download_file(PHISHING_FEED_URL, PHISHING_FEED_PATH)
        tranco_ok = download_file(TRANCO_URL, TRANCO_PATH)
        if not (phishing_ok and tranco_ok):
            print(
                "[error] Required source downloads failed. Re-run with "
                "--offline after placing files in ml/datasets/raw/."
            )
            sys.exit(1)

    phishing = clean_and_label(load_phishing_urls(args.limit), label=1)
    legitimate = clean_and_label(load_legitimate_urls(args.limit), label=0)

    combined = pd.concat([phishing, legitimate], ignore_index=True)
    combined = combined.drop_duplicates(subset="url").reset_index(drop=True)

    train_frame, test_frame = domain_grouped_split(combined)

    combined.to_csv(CLEANED_DIR / "urls.csv", index=False)
    train_frame.to_csv(TRAIN_DIR / "train.csv", index=False)
    test_frame.to_csv(TEST_DIR / "test.csv", index=False)

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "random_seed": RANDOM_SEED,
        "test_fraction_target": TEST_FRACTION,
        "split_strategy": "domain-grouped (no domain appears in both splits)",
        "sources": {
            "phishing": "Phishing.Database phishing-links-ACTIVE.txt",
            "legitimate": "Tranco top-1m (https scheme, root path)",
        },
        "counts": {
            "total": int(len(combined)),
            "phishing": int((combined["label"] == 1).sum()),
            "legitimate": int((combined["label"] == 0).sum()),
            "train": int(len(train_frame)),
            "test": int(len(test_frame)),
            "train_domains": int(train_frame["domain"].nunique()),
            "test_domains": int(test_frame["domain"].nunique()),
        },
    }
    (CLEANED_DIR / "dataset_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    print(json.dumps(report["counts"], indent=2))
    print("[done] Dataset written to ml/datasets/{cleaned,train,test}/")


if __name__ == "__main__":
    main()
