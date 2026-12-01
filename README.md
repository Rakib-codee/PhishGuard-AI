# PhishGuard AI

**An Intelligent Machine Learning-Based Phishing URL Detection and Security Analysis Platform**

PhishGuard AI is an eight-week individual university cybersecurity and machine learning engineering project designed to analyze submitted URLs, extract structural security features, classify risk using trained ML models (Random Forest and XGBoost), provide interpretable explanations, and persist scan records.

> **Important Security Note:** PhishGuard AI estimates URL risk indicators and never guarantees that a website is safe. Submitted URLs are never visited, rendered, or executed automatically.

---

## Current Status: Milestone 1 — Project Foundation & Architecture

Milestone 1 establishes the project directory layout, React + TypeScript + Vite frontend shell, Python FastAPI backend foundation, `/api/health` endpoint, frontend-to-backend Axios integration, and local execution documentation.

### Environment Verification (Google AI Studio vs. Local Execution)

| Component | Google AI Studio Container | Local Development |
| :--- | :--- | :--- |
| React + TypeScript + Vite (`port 3000`) | Supported & Running | Supported (`npm run dev`) |
| Node.js Unit Tests (`tsx --test`) | Supported & Running | Supported (`npx tsx --test`) |
| Python 3.11+ Runtime | Python 3.11.2 binary only (`pip` unavailable) | Full Python 3.12 + venv recommended |
| FastAPI + SQLAlchemy + Pytest (`port 8001`) | Source files included; cannot execute in container | Runs locally via `uvicorn` & `pytest` |
| ML Pipeline (`scikit-learn`, `xgboost`, `pandas`) | Planned Milestones 2–4 (runs locally) | Runs locally |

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
│   │   ├── models/              # ORM models (Milestone 5)
│   │   ├── schemas/             # Pydantic response/request schemas (health.py)
│   │   ├── routes/              # REST API routers (health.py -> GET /api/health)
│   │   ├── services/            # Risk & domain intelligence services (Milestones 4-5)
│   │   ├── security/            # URL sanitization & SSRF guards (Milestones 3 & 5)
│   │   ├── ml/                  # Feature extraction & inference (Milestones 3-4)
│   │   └── utils/
│   ├── tests/
│   │   └── test_health.py       # Pytest integration tests for /api/health
│   ├── requirements.txt
│   └── .env.example
├── src/                         # React + TypeScript + Vite frontend
│   ├── components/
│   ├── hooks/
│   ├── pages/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── ml/
│   ├── datasets/
│   ├── notebooks/
│   ├── training/
│   ├── models/
│   └── evaluation/
├── docs/
│   └── architecture.md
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
npx tsx --test src/utils/healthStatus.test.ts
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

Verify the FastAPI server and interactive Swagger docs:
- Health Check: `http://127.0.0.1:8001/api/health`
- Swagger UI: `http://127.0.0.1:8001/docs`

Run backend tests:

```bash
cd backend
pytest -v
```

---

## Eight-Week Development Roadmap

- **Week 1 (Milestone 1 — Complete):** Project setup, architecture, React + Vite frontend shell, FastAPI backend foundation, `/api/health`, documentation.
- **Week 2 (Milestone 2 — Next):** Dataset collection, cleaning, deduplication, and domain-grouped split strategy.
- **Week 3 (Milestone 3):** Reusable URL feature extraction engine and URL validation/sanitization.
- **Week 4 (Milestone 4):** Random Forest & XGBoost training, evaluation metrics, Joblib serialization.
- **Week 5 (Milestone 5):** FastAPI scan endpoints, SQLite persistence, SSRF-hardened domain intelligence.
- **Week 6 (Milestone 6):** Interactive scanner UI, explainability views, scan history, analytics charts.
- **Week 7 (Milestone 7):** End-to-end integration, security verification, automated test suites.
- **Week 8 (Milestone 8):** Final documentation, methodology report, and demonstration readiness.
