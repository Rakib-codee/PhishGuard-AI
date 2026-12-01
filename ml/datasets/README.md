# Datasets Directory

Dataset artifacts are organized into:

- `raw/` — Unmodified source downloads (Phishing.Database active phishing links, Tranco top-1M). Add optional `raw/phishing/*.txt` or `raw/legitimate/*.txt` files to blend in extra sources (e.g. PhishTank, OpenPhish exports).
- `cleaned/` — `urls.csv` (deduplicated, validated, labeled) and `dataset_report.json` (counts, sources, split strategy).
- `train/` — `train.csv` (domain-grouped 80%).
- `test/` — `test.csv` (held-out 20%; no domain overlap with train).

Regenerate everything with (backend virtualenv active, from repo root):

```bash
python ml/training/prepare_dataset.py          # downloads sources
python ml/training/prepare_dataset.py --offline  # uses cached raw files only
```

Raw and cleaned CSVs are git-ignored (see `.gitignore`); only this README and
the pipeline scripts are versioned.
