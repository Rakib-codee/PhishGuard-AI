"""Lexical and structural URL feature extraction engine (Milestone 3).

This module is the single canonical feature schema for PhishGuard AI. Both the
offline training pipeline (``ml/training``) and the live inference path
(``backend/app/ml/inference.py``) import from here so that feature ordering and
computation are guaranteed to be identical (training/inference parity).

All features are computed strictly from the URL string itself. No network
requests of any kind are issued toward the submitted URL.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from functools import lru_cache
from urllib.parse import urlparse

# Ordered feature schema. The order is part of the model contract and must
# never change without retraining; it is persisted to feature_schema.json.
FEATURE_NAMES: list[str] = [
    "url_length",
    "hostname_length",
    "path_length",
    "query_length",
    "num_dots",
    "num_hyphens",
    "num_underscores",
    "num_slashes",
    "num_digits",
    "digit_ratio",
    "num_special_chars",
    "hostname_entropy",
    "num_subdomains",
    "subdomain_hyphens",
    "tld_length",
    "num_params",
    "has_ip_host",
    "uses_https",
    "has_at_symbol",
    "has_double_slash_redirect",
    "has_non_default_port",
    "has_hex_encoding",
    "has_punycode",
    "suspicious_keyword_count",
    "brand_in_hostname_mismatch",
    "is_shortening_service",
]

FEATURE_COUNT = len(FEATURE_NAMES)

# Keywords frequently observed in phishing URLs (credential harvesting lures,
# urgency triggers, and fake-security wording).
SUSPICIOUS_KEYWORDS: tuple[str, ...] = (
    "login", "signin", "sign-in", "verify", "verification", "verifyaccount",
    "account", "update", "confirm", "confirmation", "secure", "security",
    "banking", "password", "passwd", "credential", "wallet", "billing",
    "invoice", "payment", "paynow", "support", "helpdesk", "service",
    "suspend", "suspended", "restrict", "restricted", "unlock", "locked",
    "alert", "warning", "urgent", "expire", "expired", "renew", "validate",
    "authenticate", "recover", "recovery", "reset", "bonus", "free",
    "winner", "prize", "claim", "gift", "refund", "tax", "irs",
)

# Well-known brands commonly impersonated in phishing campaigns. A match in the
# hostname that is NOT the registered domain is a strong phishing indicator.
IMPERSONATED_BRANDS: tuple[str, ...] = (
    "paypal", "apple", "icloud", "microsoft", "office365", "outlook",
    "google", "gmail", "youtube", "facebook", "instagram", "whatsapp",
    "amazon", "netflix", "spotify", "linkedin", "twitter", "chase",
    "wellsfargo", "bankofamerica", "citibank", "hsbc", "barclays",
    "coinbase", "binance", "blockchain", "metamask", "dhl", "fedex", "ups",
    "usps", "dropbox", "adobe", "ebay", "yahoo", "aol", "att", "verizon",
    "steam", "epicgames", "roblox", "discord", "telegram", "tiktok",
)

# Free URL-shortening and redirect services frequently abused to mask targets.
SHORTENING_SERVICES: tuple[str, ...] = (
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
    "adf.ly", "bit.do", "mcaf.ee", "su.pr", "shorte.st", "cutt.ly",
    "tiny.cc", "rb.gy", "shorturl.at", "rebrand.ly", "bl.ink", "t2m.io",
)

# Common public suffixes treated as multi-label TLDs when counting subdomains.
# This is a deliberately small static list; the goal is stable, offline,
# deterministic feature values rather than full PSL coverage.
MULTI_LABEL_TLDS: frozenset[str] = frozenset(
    {
        "co.uk", "org.uk", "ac.uk", "gov.uk", "co.jp", "or.jp", "ne.jp",
        "co.in", "com.au", "net.au", "org.au", "com.br", "com.cn", "com.hk",
        "com.sg", "com.tw", "co.nz", "co.za", "com.mx", "com.tr", "co.kr",
    }
)

_IPV4_PATTERN = re.compile(
    r"^(?:\d{1,3}\.){3}\d{1,3}$"
)
_HEX_IP_PATTERN = re.compile(r"^0x[0-9a-fA-F]+$")
_HEX_ESCAPE_PATTERN = re.compile(r"%[0-9a-fA-F]{2}")
_PARAM_PATTERN = re.compile(r"[?&]([^=&]+)=")


@dataclass(frozen=True)
class ParsedURL:
    """Minimal parsed representation of a URL for feature computation."""

    scheme: str
    hostname: str
    path: str
    query: str
    port: int | None
    full_url: str


def parse_url(url: str) -> ParsedURL:
    """Parse a normalized URL string into the components used for features.

    The input is expected to have passed ``url_sanitizer.normalize_url`` first,
    which guarantees a scheme and hostname. Defensive fallbacks are kept so the
    extractor never raises during batch dataset processing.
    """
    candidate = url.strip()
    if "://" not in candidate:
        candidate = f"http://{candidate}"
    parsed = urlparse(candidate)

    hostname = (parsed.hostname or "").lower().rstrip(".")
    path = parsed.path or ""
    query = parsed.query or ""
    try:
        port = parsed.port
    except ValueError:
        port = None

    return ParsedURL(
        scheme=(parsed.scheme or "http").lower(),
        hostname=hostname,
        path=path,
        query=query,
        port=port,
        full_url=candidate,
    )


def _shannon_entropy(text: str) -> float:
    """Compute Shannon entropy (bits per character) of a string."""
    if not text:
        return 0.0
    length = len(text)
    frequencies: dict[str, int] = {}
    for char in text:
        frequencies[char] = frequencies.get(char, 0) + 1
    return -sum(
        (count / length) * math.log2(count / length)
        for count in frequencies.values()
    )


def _registered_domain_parts(hostname: str) -> tuple[list[str], str]:
    """Split a hostname into subdomain labels and the registered domain + TLD.

    Returns (subdomain_labels, registered_domain_with_tld). Based on the static
    multi-label TLD list; deterministic and offline by design.
    """
    labels = [label for label in hostname.split(".") if label]
    if len(labels) <= 2 or _is_ip_host(hostname):
        # An IP host has no subdomains/registered domain split; returning
        # the last labels would invent a domain such as "168.1.1".
        return [], hostname

    tld_labels = 1
    candidate_two = ".".join(labels[-2:])
    if candidate_two in MULTI_LABEL_TLDS:
        tld_labels = 2

    registered = ".".join(labels[-(tld_labels + 1):])
    subdomains = labels[: -(tld_labels + 1)]
    return subdomains, registered


def _is_ip_host(hostname: str) -> bool:
    """Detect IPv4 (dotted or hex/octal obfuscated) hostnames."""
    if _IPV4_PATTERN.match(hostname):
        return True
    if _HEX_IP_PATTERN.match(hostname):
        return True
    # Obfuscated forms such as 0x7f.0.0.1 or mixed octal/octet encodings.
    if hostname and all(
        part.isdigit() or part.lower().startswith("0x")
        for part in hostname.split(".")
    ):
        return any("." in hostname for _ in (0,)) and len(hostname.split(".")) >= 2
    return False


@lru_cache(maxsize=1)
def _brand_pattern() -> re.Pattern[str]:
    return re.compile(
        "|".join(re.escape(brand) for brand in IMPERSONATED_BRANDS)
    )


def registered_domain(url: str) -> str:
    """Return the registered domain (domain + TLD) for a URL.

    Used by the dataset pipeline to perform domain-grouped splitting so that
    no registered domain appears in both the training and test sets, and by
    domain-intelligence services for WHOIS lookups.
    """
    parsed = parse_url(url)
    _, domain = _registered_domain_parts(parsed.hostname)
    return domain


def extract_features(url: str) -> dict[str, float]:
    """Extract the ordered lexical feature vector for a URL.

    Returns a mapping of feature name to numeric value keyed by
    ``FEATURE_NAMES``. Pure string analysis only; performs no I/O.
    """
    parsed = parse_url(url)
    hostname = parsed.hostname
    path = parsed.path
    query = parsed.query
    full = parsed.full_url

    subdomains, registered = _registered_domain_parts(hostname)
    tld = hostname.rsplit(".", 1)[-1] if "." in hostname else hostname

    letters = sum(1 for char in full if char.isalpha())
    digits = sum(1 for char in full if char.isdigit())
    special_chars = sum(
        1 for char in full if not char.isalnum() and char not in ":/?#.-_="
    )

    lowered = full.lower()
    keyword_hits = sum(
        1 for keyword in SUSPICIOUS_KEYWORDS if keyword in lowered
    )

    brand_match = False
    if hostname:
        # Compare whole hyphen/dot-separated tokens, not substrings, so
        # "paypal-secure.com" and "paypal.com.evil-host.tk" are flagged
        # while innocent words containing a brand ("pineapple.com"
        # contains "apple") and the brand's own domain
        # ("login.paypal.com") are not.
        tokens = {
            token
            for label in hostname.split(".")
            for token in label.split("-")
            if token
        }
        registered_label = registered.split(".")[0] if registered else ""
        brand_match = any(
            brand in tokens and brand != registered_label
            for brand in IMPERSONATED_BRANDS
        )

    non_default_port = parsed.port not in (None, 80, 443)
    params = _PARAM_PATTERN.findall("?" + query) if query else []

    raw_values: dict[str, float] = {
        "url_length": float(len(full)),
        "hostname_length": float(len(hostname)),
        "path_length": float(len(path)),
        "query_length": float(len(query)),
        "num_dots": float(full.count(".")),
        "num_hyphens": float(full.count("-")),
        "num_underscores": float(full.count("_")),
        "num_slashes": float(full.count("/")),
        "num_digits": float(digits),
        "digit_ratio": digits / len(full) if full else 0.0,
        "num_special_chars": float(special_chars),
        "hostname_entropy": _shannon_entropy(hostname),
        "num_subdomains": float(len(subdomains)),
        "subdomain_hyphens": float(sum(s.count("-") for s in subdomains)),
        "tld_length": float(len(tld)),
        "num_params": float(len(params)),
        "has_ip_host": 1.0 if _is_ip_host(hostname) else 0.0,
        "uses_https": 1.0 if parsed.scheme == "https" else 0.0,
        "has_at_symbol": 1.0 if "@" in full else 0.0,
        "has_double_slash_redirect": 1.0 if "//" in path else 0.0,
        "has_non_default_port": 1.0 if non_default_port else 0.0,
        "has_hex_encoding": 1.0 if _HEX_ESCAPE_PATTERN.search(full) else 0.0,
        "has_punycode": 1.0 if "xn--" in hostname else 0.0,
        "suspicious_keyword_count": float(keyword_hits),
        "brand_in_hostname_mismatch": 1.0 if brand_match else 0.0,
        "is_shortening_service": (
            1.0 if registered in SHORTENING_SERVICES else 0.0
        ),
    }

    # Guarantee schema completeness and ordering even if a key was missed.
    return {name: float(raw_values[name]) for name in FEATURE_NAMES}


def extract_feature_vector(url: str) -> list[float]:
    """Return the feature values as an ordered list matching FEATURE_NAMES."""
    features = extract_features(url)
    return [features[name] for name in FEATURE_NAMES]


def feature_schema_document() -> dict[str, object]:
    """Return the serializable schema persisted alongside trained models."""
    return {
        "version": 1,
        "feature_count": FEATURE_COUNT,
        "feature_names": FEATURE_NAMES,
        "description": (
            "Lexical/structural URL features extracted without network access. "
            "Order is contractual between training and inference."
        ),
    }
