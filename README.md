# PhishGuard AI

**An Intelligent Machine Learning-Based Phishing URL Detection and Security Analysis Platform**

PhishGuard AI analyzes submitted URLs, extracts structural security features, classifies risk using trained ML models (Random Forest and XGBoost ensemble), provides interpretable explanations, and persists scan records with history, analytics, and CSV export.

> **Important Security Note:** PhishGuard AI estimates URL risk indicators and never guarantees that a website is safe. Submitted URLs are never visited, rendered, or executed automatically.

---

## Current Status: Complete — All 8 Milestones Delivered

- **Milestone 1:** Project architecture, React + Vite frontend shell, FastAPI foundation, `/api/health`.
- **Milestone 2:** Dataset pipeline (Phishing.Database + Tranco), cleaning, deduplication, domain-grouped split (`ml/training/prepare_dataset.py`).
- **Milestone 3:** 26-feature lexical/structural URL extraction engine + strict URL validation/sanitization (`backend/app/ml/features.py`, `backend/app/security/url_sanitizer.py`).
- **Milestone 4:** Random Forest & XGBoost training, held-out evaluation (accuracy ≈ 99.3%, ROC-AUC 0.9998), Joblib serialization (`ml/training/train_model.py`).
- **Milestone 5:** Scan endpoints, SQLite persistence, SSRF-hardened DNS/TLS/WHOIS domain intelligence, risk scoring.
- **Milestone 6:** Interactive scanner, explainability views, scan history, Recharts analytics, model transparency pages.
- **Milestone 7:** 58 backend pytest cases + 12 frontend tsx tests, SSRF and malformed-input verification.
- **Milestone 8:** Documentation set in `docs/` (architecture, methodology, API reference, testing report).

### Environment Verification (Google AI Studio vs. Local Execution)

| Component | Google AI Studio Container | Local Development |
| :--- | :--- | :--- |
| React + TypeScript + Vite (`port 3000`) | Supported & Running | Supported (`npm run dev`) |
| Node.js Unit Tests (`tsx --test`) | Supported & Running | Supported (`npx tsx --test`) |
| Python 3.11+ Runtime | Python 3.11.2 binary only (`pip` unavailable) | Full Python 3.11/3.12 + venv recommended |
| FastAPI + SQLAlchemy + Pytest (`port 8001`) | Source files included; cannot execute in container | Runs locally via `uvicorn` & `pytest` |
| ML Pipeline (`scikit-learn`, `xgboost`, `pandas`) | Runs locally | Runs locally |

Because Google AI Studio Build containers do not include `pip` or Python packages (`fastapi`, `uvicorn`, `sqlalchemy`, `scikit-learn`), the Python FastAPI backend is provided as complete source code under `backend/` and must be launched locally to serve live `/api/*` responses. When running in AI Studio preview without a local backend on port 8001, the frontend honestly reports the backend as offline rather than fabricating API responses.

---

## Project Directory Structure

Note: The React + TypeScript + Vite frontend resides at the repository root (`src/`, `index.html`, `package.json`, `vite.config.ts`) to maintain compatibility with the AI Studio Vite build pipeline alongside `backend/`, `ml/`, and `docs/`.

```text
PhishGuard-AI/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point, CORS, logging, exception handlers
│   │   ├── config.py            # Pydantic BaseSettings environment config
│   │   ├── database.py          # SQLAlchemy engine, session dependency, DB check
│   │   ├── models/              # ORM models (scan.py)
│   │   ├── schemas/             # Pydantic schemas (health.py, scan.py)
│   │   ├── routes/              # REST routers (health, scans, model_info)
│   │   ├── services/            # scan orchestration, risk scoring, domain intelligence
│   │   ├── security/            # URL sanitization (M3) & SSRF guards (M5)
│   │   ├── ml/                  # features.py (canonical schema) & inference.py
│   │   └── utils/
│   ├── tests/                   # 58 pytest cases (health, features, security, scans)
│   ├── requirements.txt
│   └── .env.example
├── src/                         # React + TypeScript + Vite frontend
│   ├── components/              # Sidebar, TopHeader, HealthStatusPanel, RiskGauge, ...
│   ├── hooks/
│   ├── pages/                   # Dashboard, Scanner, Results, History, Analytics, ModelInfo, About
│   ├── services/                # Axios API client
│   ├── types/
│   ├── utils/                   # healthStatus + risk helpers (with tsx tests)
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── ml/
│   ├── datasets/                # raw / cleaned / train / test + dataset_report.json
│   ├── training/                # prepare_dataset.py (M2), train_model.py (M4)
│   ├── models/                  # *.joblib artifacts, feature_schema.json, model_metadata.json
│   └── evaluation/              # evaluation_report.json
├── docs/
│   ├── architecture.md
│   ├── methodology.md
│   ├── api.md
│   └── testing.md
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Local Setup & Execution Instructions

### 1. Frontend (React + Vite on Port 3000)

```bash
cp .env.example .env
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`. Vite proxies `/api/*` requests to `http://127.0.0.1:8001` by default.

Frontend unit tests & checks:

```bash
npx tsx --test src/utils/*.test.ts
npm run lint
npm run build
```

### 2. Backend (Python FastAPI on Port 8001)

Requires Python 3.11 or 3.12+.

```bash
cd backend
cp .env.example .env
python -m venv .venv

# macOS / Linux:
source .venv/bin/activate
# Windows PowerShell:
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

> **macOS note:** XGBoost requires the OpenMP runtime: `brew install libomp`.

Verify the FastAPI server and interactive Swagger docs:
- Health Check: `http://127.0.0.1:8001/api/health`
- Swagger UI: `http://127.0.0.1:8001/docs`

Run backend tests:

```bash
cd backend
pytest -v
```

### 3. Dataset & Model Training (Milestones 2 & 4)

With the backend virtualenv active, from the repository root:

```bash
# Download, clean, deduplicate, and domain-grouped split (cached afterwards):
python ml/training/prepare_dataset.py            # add --offline to skip downloads

# Train Random Forest + XGBoost and serialize artifacts:
python ml/training/train_model.py
```

Artifacts land in `ml/models/` (`random_forest.joblib`, `xgboost.joblib`,
`feature_schema.json`, `model_metadata.json`) and `ml/evaluation/evaluation_report.json`.
The FastAPI scan endpoints report `503` until these artifacts exist.

---

## API Overview

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | `/api/health` | Service, database, and ML engine readiness |
| POST | `/api/scan` | Analyze + persist a URL (optional SSRF-guarded domain intel) |
| GET | `/api/scans` | History with search/filter/sort/pagination |
| GET | `/api/scans/{id}` | Full scan detail with features & explanation |
| DELETE | `/api/scans/{id}` | Delete a record |
| GET | `/api/export/csv` | CSV export of all scans |
| GET | `/api/analytics` | Chart aggregations (trends, distributions) |
| GET | `/api/dashboard/stats` | Headline metrics + recent scans |
| GET | `/api/model/info` | Artifacts, dataset provenance, feature schema |
| GET | `/api/model/metrics` | Held-out evaluation metrics |

Full request/response details: `docs/api.md`.

## Eight-Week Development Roadmap — Delivered

- **Week 1 (Milestone 1):** Project setup, architecture, React + Vite frontend shell, FastAPI backend foundation, `/api/health`, documentation.
- **Week 2 (Milestone 2):** Dataset collection, cleaning, deduplication, and domain-grouped split strategy.
- **Week 3 (Milestone 3):** Reusable URL feature extraction engine and URL validation/sanitization.
- **Week 4 (Milestone 4):** Random Forest & XGBoost training, evaluation metrics, Joblib serialization.
- **Week 5 (Milestone 5):** FastAPI scan endpoints, SQLite persistence, SSRF-hardened domain intelligence.
- **Week 6 (Milestone 6):** Interactive scanner UI, explainability views, scan history, analytics charts.
- **Week 7 (Milestone 7):** End-to-end integration, security verification, automated test suites.
- **Week 8 (Milestone 8):** Final documentation, methodology report, and demonstration readiness.
