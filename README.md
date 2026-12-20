<div align="center">

# 🛡️ PhishGuard AI

**An Intelligent Machine Learning–Based Phishing URL Detection & Security Analysis Platform**

[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.6-F7931E?style=flat-square&logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![XGBoost](https://img.shields.io/badge/XGBoost-2.1-EB5B2D?style=flat-square)](https://xgboost.readthedocs.io/)
[![Tests](https://img.shields.io/badge/Tests-70%20Passing-22C55E?style=flat-square)](#-testing--quality-gates)
[![Milestones](https://img.shields.io/badge/Milestones-8%20of%208%20Complete-3B82F6?style=flat-square)](#-development-roadmap)

*Lexical URL analysis · Random Forest + XGBoost ensemble · SSRF-hardened domain intelligence · Explainable risk scoring · Persistent scan audit trail*

[Quick Start](#-quick-start) · [Architecture](#-system-architecture) · [API Reference](docs/api.md) · [Methodology](docs/methodology.md) · [Testing Report](docs/testing.md)

</div>

---

## 📌 Overview

**PhishGuard AI** estimates the risk of any submitted URL — **Legitimate**, **Suspicious**, or **Phishing** — using a trained **Random Forest + XGBoost ensemble** over 26 lexical and structural URL features. Every prediction is paired with **interpretable feature attribution**, an optional **SSRF-guarded domain-intelligence layer** (DNS · TLS · WHOIS), and a complete **SQLite-backed audit history** with analytics and CSV export.

> ⚠️ **Security Note:** PhishGuard AI estimates *risk indicators* and **never guarantees that a website is safe**. Submitted URLs are **never visited, rendered, or executed** — all ML inference is performed on the URL string alone.

---

## ✨ Key Capabilities

| Capability | Description |
| :--- | :--- |
| 🔍 **Lexical ML Detection** | 26-feature extraction engine (entropy, IP hosts, punycode, brand-impersonation, shorteners, hex obfuscation…) — zero network access to the target |
| 🌲⚡ **Dual-Model Ensemble** | Random Forest + XGBoost with per-model probabilities and a combined 0–100 risk score |
| 🧠 **Explainability** | Feature attribution ranked by trained model importance, with plain-language reasoning and direction of influence |
| 🛡️ **SSRF-Hardened Intel** | Opt-in DNS / TLS certificate / WHOIS metadata — private, loopback, link-local, multicast & reserved ranges blocked; no content fetching, no redirects |
| 🗂️ **Audit History** | SQLite persistence with full-text search, classification filters, sorting, pagination, deletion, and one-click **CSV export** |
| 📊 **Analytics Dashboard** | Recharts visualizations: daily trends, classification donut, risk-band histogram, live headline metrics |
| 📈 **Model Transparency** | Held-out metrics, confusion matrices, feature-importance charts, ordered feature schema |
| ✅ **Verified Quality** | 58 backend pytest cases + 12 frontend test-runner suites + strict TypeScript & production build gates |

---

## 📊 Model Performance (Held-Out Test Set — 4,885 Unseen-Domain URLs)

| Metric | 🌲 Random Forest | ⚡ XGBoost |
| :--- | :---: | :---: |
| **Accuracy** | 99.06% | 98.67% |
| **Precision** | 99.38% | 99.30% |
| **Recall** | 98.73% | 98.04% |
| **F1 Score** | 99.06% | 98.66% |
| **ROC-AUC** | 0.9998 | 0.9996 |
| **False-Positive Rate** | 0.62% | 0.70% |
| **Confusion Matrix** (TN / FP / FN / TP) | 2422 / 15 / 31 / 2417 | 2420 / 17 / 48 / 2400 |

> **Anti-leakage guarantee:** the test set is a **domain-grouped split** — no registered domain appears in both train and test. Metrics measure generalization to *unseen domains*, not memorization. Details: [docs/methodology.md](docs/methodology.md).

---

## 🏗️ System Architecture

```text
USER
  │
  ▼
REACT 19 + TYPESCRIPT + VITE FRONTEND ────────────── Port 3000
  │  (Axios REST · /api proxy)
  ▼
FASTAPI + SQLALCHEMY REST API ────────────────────── Port 8001
  │
  ├──────────────────────┐
  ▼                      ▼
URL FEATURE ENGINE   DOMAIN INTELLIGENCE (opt-in)
26 lexical features  DNS · TLS · WHOIS
  │                  SSRF-guarded · timeouts
  ▼                      ▼
ML ENSEMBLE          metadata only — never content
(RF + XGBoost)           │
  └──────────┬───────────┘
             ▼
     RISK ASSESSMENT (0–100 · Low/Medium/High)
             ▼
     EXPLANATION ENGINE (feature attribution + guidance)
             ▼
     SQLITE / POSTGRESQL (scan_records)
             ▼
     SECURITY DASHBOARD (history · analytics · CSV export)
```

**Design principles**

- **Training/inference parity** — one canonical feature module (`backend/app/ml/features.py`) serves both the offline training pipeline and live scans; the ordered schema is serialized with the model artifacts.
- **Zero-target-contact** — ML inference never issues network requests toward a submitted URL; domain intelligence is opt-in and reads infrastructure metadata only.
- **Honest degradation** — the UI reports backend-offline and untrained-model states explicitly instead of fabricating responses.

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
| :--- | :--- |
| Node.js | 18+ |
| Python | 3.11 / 3.12+ |
| macOS XGBoost runtime | `brew install libomp` |

### 1 · Backend — FastAPI (port 8001)

```bash
cd backend
cp .env.example .env
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Verify: [`http://127.0.0.1:8001/api/health`](http://127.0.0.1:8001/api/health) · Swagger UI at [`/docs`](http://127.0.0.1:8001/docs)

### 2 · Frontend — React + Vite (port 3000)

```bash
cp .env.example .env
npm install
npm run dev
```

Open [`http://localhost:3000`](http://localhost:3000) — Vite proxies `/api/*` to the backend automatically.

### 3 · Rebuild Dataset & Models *(optional — artifacts are reproducible)*

```bash
# with the backend virtualenv active, from the repo root:
python ml/training/prepare_dataset.py     # download · clean · dedupe · domain-grouped split
python ml/training/train_model.py         # train RF + XGBoost · serialize Joblib artifacts
```

Artifacts → `ml/models/` (`*.joblib`, `feature_schema.json`, `model_metadata.json`) and `ml/evaluation/evaluation_report.json`. The API returns `503` on `/api/scan` until artifacts exist.

---

## 🖥️ Application Tour

| View | What it does |
| :--- | :--- |
| **Dashboard** | Live platform metrics, backend health verification, recent scans, environment matrix |
| **URL Scanner** | Single + bulk scanning (paste or upload .txt/.csv, up to 50 URLs, batch CSV download) with opt-in domain intelligence; example URLs included |
| **Scan Results** | SVG risk gauge, ensemble probabilities, ranked feature attribution, domain findings, security guidance |
| **Scan History** | Search · filter · sort · paginate · delete · CSV export of the full audit log |
| **Analytics** | Daily trend lines, classification donut, 0–100 risk-band histogram |
| **Model Info** | Per-model metrics, confusion matrices, feature-importance chart, ordered feature schema |
| **About** | Methodology summary and safety disclaimers |

---

## 🔌 API Surface

Base: `http://127.0.0.1:8001/api` — full request/response reference in [docs/api.md](docs/api.md)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Service, database & ML-engine readiness |
| `POST` | `/scan` | Analyze + persist a URL (optional SSRF-guarded intel) |
| `POST` | `/scan/bulk` | Analyze up to 50 URLs in one batch (per-URL errors) |
| `GET` | `/scans` | History — search, filter, sort, pagination |
| `GET` | `/scans/{id}` | Full scan detail (features · explanation · intel) |
| `DELETE` | `/scans/{id}` | Remove a record |
| `GET` | `/export/csv` | Stream complete history as CSV |
| `GET` | `/analytics` | Chart aggregations (trends · distributions) |
| `GET` | `/dashboard/stats` | Headline metrics + recent scans |
| `GET` | `/model/info` | Artifacts · dataset provenance · feature schema |
| `GET` | `/model/metrics` | Held-out evaluation report |

---

## 🧪 Testing & Quality Gates

| Suite | Command | Coverage |
| :--- | :--- | :--- |
| Backend (pytest) | `cd backend && pytest -v` | **58 tests** — features, sanitizer, SSRF guards, scan lifecycle, analytics, CSV export, model endpoints (isolated temp SQLite DB) |
| Frontend (node:test) | `npx tsx --test src/utils/*.test.ts` | **12 tests** — health normalization, risk thresholds, formatting utilities |
| Type check | `npm run lint` | `tsc --noEmit` — clean |
| Production build | `npm run build` | Vite build — succeeds |

Full report: [docs/testing.md](docs/testing.md)

---

## 📁 Repository Layout

```text
PhishGuard-AI/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entry · CORS · exception handlers
│   │   ├── config.py                # Pydantic BaseSettings
│   │   ├── database.py              # SQLAlchemy engine & session
│   │   ├── models/                  # ORM — ScanRecord
│   │   ├── schemas/                 # Pydantic contracts
│   │   ├── routes/                  # health · scans · model_info
│   │   ├── services/                # scan orchestration · risk · domain intel
│   │   ├── security/                # url_sanitizer · ssrf guards
│   │   └── ml/                      # features (canonical schema) · inference
│   ├── tests/                       # 58 pytest cases
│   └── requirements.txt
├── src/                             # React 19 + TS + Vite frontend
│   ├── components/                  # Sidebar · TopHeader · RiskGauge · ...
│   ├── pages/                       # Dashboard · Scanner · Results · History · Analytics · ModelInfo · About
│   ├── services/                    # Axios client
│   └── utils/                       # healthStatus · risk (+ tsx tests)
├── ml/
│   ├── datasets/                    # raw · cleaned · train · test + report
│   ├── training/                    # prepare_dataset.py · train_model.py
│   ├── models/                      # joblib artifacts · schema · metadata
│   └── evaluation/                  # evaluation_report.json
├── docs/
│   ├── architecture.md              # system design & data flow
│   ├── methodology.md               # dataset · features · metrics · limitations
│   ├── api.md                       # endpoint reference
│   └── testing.md                   # verification report
└── README.md                        # ← you are here
```

---

## 🗺️ Development Roadmap

- [x] **Week 1 — Foundation:** repo architecture, React shell, FastAPI foundation, `/api/health`
- [x] **Week 2 — Dataset:** collection, cleaning, deduplication, domain-grouped split
- [x] **Week 3 — Features:** 26-feature extraction engine + URL validation/sanitization
- [x] **Week 4 — Training:** Random Forest & XGBoost, evaluation, Joblib serialization
- [x] **Week 5 — API & Intel:** scan endpoints, SQLite persistence, SSRF-hardened domain intelligence
- [x] **Week 6 — Dashboard:** scanner UI, explainability, history, analytics charts
- [x] **Week 7 — Verification:** end-to-end integration, security verification, automated test suites
- [x] **Week 8 — Documentation:** methodology report, API docs, testing report, demo readiness

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · Axios · Recharts · Lucide |
| **Backend** | Python 3.11 · FastAPI · Pydantic v2 · SQLAlchemy 2.0 · Uvicorn |
| **ML Engine** | scikit-learn (RandomForest) · XGBoost · pandas · NumPy · Joblib |
| **Domain Intel** | dnspython · ssl/socket (TLS) · python-whois — SSRF-guarded |
| **Persistence** | SQLite (dev) · PostgreSQL via `DATABASE_URL` |
| **Testing** | pytest · FastAPI TestClient · node:test (tsx) · tsc · Vite build |

---

## ⚖️ Limitations & Responsible Use

- Metrics reflect the public corpus (Phishing.Database + Tranco). Adversarial URLs crafted to appear lexically clean are underrepresented; real-world false-negative rates will be higher.
- PhishGuard AI is a **decision-support signal**, not a verdict — always verify the registered domain before entering credentials.
- Domain intelligence is opt-in per scan, metadata-only, and blocked for non-public address ranges by design.

---

<div align="center">

**PhishGuard AI v1.0** · University Cybersecurity & ML Engineering Project · All 8 milestones delivered

*Risk estimator only — no automated analyzer can guarantee that a website is safe.*

</div>
