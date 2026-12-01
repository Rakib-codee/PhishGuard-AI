# PhishGuard AI — System Architecture (Milestone 1 Baseline)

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
URL FEATURE ENGINE   DOMAIN INTELLIGENCE
  |                       |
  v                       v
ML CLASSIFICATION    DNS / TLS / WHOIS
  |                       |
  +-----------+-----------+
              |
              v
       RISK ASSESSMENT
              |
              v
       EXPLANATION ENGINE
              |
              v
      SQLITE / POSTGRESQL
              |
              v
      SECURITY DASHBOARD
```

## 2. Separation of Concerns

- **URL-based ML Prediction** operates solely on lexical and structural features extracted from the submitted URL string without issuing outbound network requests to the target website.
- **Domain Intelligence Analysis** (DNS, TLS certificate metadata, WHOIS registration) is decoupled, optional, and guarded by strict SSRF protections (private/loopback/link-local IP filtering, timeouts, no redirect following, no arbitrary content fetching).
- **Persistence** uses SQLAlchemy 2.0 with SQLite for local development (`sqlite:///./phishguard.db`) and supports PostgreSQL via `DATABASE_URL`.

## 3. Milestone 1 Implemented Boundary

In Milestone 1, the following foundation is active:
- Frontend shell (`src/`): React 19, TypeScript, Vite, Tailwind CSS, Axios health client, responsive sidebar layout, and dashboard/navigation views.
- Backend API (`backend/`): FastAPI app factory, Pydantic `BaseSettings`, SQLAlchemy engine + connectivity check, restrictive CORS, centralized exception handling, and `GET /api/health`.
- Environment split: The Vite frontend executes inside Google AI Studio on port 3000, while the Python FastAPI backend executes locally on port 8001 because the AI Studio container lacks `pip` and Python ML/API packages.
