# PhishGuard AI — System Architecture (Final, Milestones 1–8)

## 1. High-Level Pipeline

```
USER
  |
  v
REACT + TYPESCRIPT + VITE FRONTEND (Port 3000)
  |
  v  (Axios REST over /api -> Vite proxy or VITE_API_BASE_URL)
FASTAPI REST API (Port 8001)
  |
  +-----------------------+
  |                       |
  v                       v
URL FEATURE ENGINE   DOMAIN INTELLIGENCE (opt-in)
(app.ml.features)    (app.services.domain_intel)
  |                       |
  v                       v
ML ENSEMBLE          DNS / TLS / WHOIS
(RF + XGBoost)       (SSRF-guarded)
  |                       |
  +-----------+-----------+
              |
              v
       RISK ASSESSMENT (0-100)
              |
              v
       EXPLANATION ENGINE
              |
              v
      SQLITE / POSTGRESQL (scan_records)
              |
              v
      SECURITY DASHBOARD
```

## 2. Separation of Concerns

- **URL-based ML Prediction** operates solely on lexical and structural features extracted from the submitted URL string (`backend/app/ml/features.py`) without issuing outbound network requests to the target website.
- **Domain Intelligence Analysis** (`backend/app/services/domain_intel.py`) is opt-in per scan, decoupled, and guarded by strict SSRF protections (`backend/app/security/ssrf.py`): private/loopback/link-local/reserved IP filtering, short timeouts, no redirect following, and no content fetching — DNS answers, TLS certificate metadata, and WHOIS registration data only.
- **Persistence** uses SQLAlchemy 2.0 with SQLite for local development (`sqlite:///./phishguard.db`) and supports PostgreSQL via `DATABASE_URL`.

## 3. Training/Inference Parity

The canonical 26-feature schema lives in `backend/app/ml/features.py`. The
offline pipeline (`ml/training/prepare_dataset.py`, `ml/training/train_model.py`)
imports that module directly, so the vector seen by the models during training
is byte-identical to the vector computed for live scans. The ordered schema is
persisted to `ml/models/feature_schema.json` with each training run.

## 4. Dataset & Training (Milestones 2 & 4)

- **Sources:** Phishing.Database active phishing links (label 1) and the Tranco
  top-1M ranking (label 0), normalized through the same URL sanitizer used at
  scan time. Legitimate Tranco domains are deterministically expanded with
  common benign paths/query strings so the class is not trivially separable.
- **Split:** domain-grouped 80/20 split — no registered domain appears in both
  train and test, preventing leakage from shared phishing-kit domains.
- **Models:** RandomForestClassifier (200 trees, class-balanced) and
  XGBClassifier (300 rounds, depth 8), serialized with Joblib to `ml/models/`.
- **Evaluation:** `ml/evaluation/evaluation_report.json` records accuracy,
  precision, recall, F1, ROC-AUC, false-positive rate, confusion matrix, and
  top feature importances per model on the held-out test set.

## 5. API Surface (Milestone 5)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | `/api/health` | Service, database, and ML engine readiness |
| POST | `/api/scan` | Validate + classify a URL, persist the record |
| GET | `/api/scans` | History with search, classification filter, sort, pagination |
| GET | `/api/scans/{id}` | Full scan detail (features, explanation, intel) |
| DELETE | `/api/scans/{id}` | Remove a scan record |
| GET | `/api/export/csv` | CSV export of the complete history |
| GET | `/api/analytics` | Aggregates for charts (daily activity, distributions) |
| GET | `/api/dashboard/stats` | Headline metrics + recent scans |
| GET | `/api/model/info` | Artifacts, dataset provenance, feature schema |
| GET | `/api/model/metrics` | Held-out evaluation report |

Interactive OpenAPI documentation is served at `/docs`.

## 6. Frontend (Milestone 6)

React 19 + TypeScript + Vite + Tailwind CSS 4 with a responsive sidebar shell:

- **Dashboard** — platform metrics, backend health, recent scans, environment matrix.
- **URL Scanner** — validated submission form with opt-in domain intelligence.
- **Scan Results** — risk gauge, ensemble probabilities, feature attribution, domain findings, security guidance.
- **Scan History** — search/filter/sort/pagination, record deletion, CSV export.
- **Analytics** — Recharts daily trend lines, classification donut, risk-band histogram.
- **Model Info** — per-model metrics, confusion matrices, feature importance chart, ordered feature schema.
- **About** — methodology summary and safety disclaimers.

## 7. Verification (Milestone 7)

- `backend/tests/`: 58 pytest cases covering feature extraction, URL
  sanitization, SSRF guards, the complete scan lifecycle, analytics, CSV
  export, and model endpoints against an isolated temporary SQLite database.
- `src/utils/*.test.ts`: Node test-runner suites (`tsx --test`) for health
  normalization and risk-formatting utilities.
- `npm run lint` (tsc) and `npm run build` gate the frontend.
