import type {
  EnvironmentCapability,
  HealthCheckResult,
  HealthResponse,
  MilestoneItem,
} from '../types/api';

export function resolveApiBaseUrl(envBaseUrl?: string): string {
  const trimmed = (envBaseUrl ?? '').trim();
  if (!trimmed) {
    return '/api';
  }
  return trimmed.replace(/\/+$/, '');
}

export function normalizeHealthResponse(
  payload: Partial<HealthResponse> | null | undefined,
  latencyMs: number,
  checkedAtIso: string
): HealthCheckResult {
  if (
    !payload ||
    typeof payload.status !== 'string' ||
    typeof payload.service !== 'string'
  ) {
    return {
      connectionStatus: 'unavailable',
      data: null,
      errorMessage:
        'Received an unexpected response format from /api/health.',
      latencyMs,
      checkedAt: checkedAtIso,
    };
  }

  const normalized: HealthResponse = {
    status: payload.status === 'healthy' ? 'healthy' : 'degraded',
    service: payload.service,
    version: payload.version ?? '0.1.0',
    milestone: typeof payload.milestone === 'number' ? payload.milestone : 1,
    environment: payload.environment ?? 'unknown',
    database_status: payload.database_status ?? 'unknown',
    ml_engine_status: payload.ml_engine_status ?? 'pending_milestone_4',
    timestamp: payload.timestamp ?? checkedAtIso,
  };

  return {
    connectionStatus:
      normalized.status === 'healthy' ? 'connected' : 'degraded',
    data: normalized,
    errorMessage:
      normalized.status === 'degraded'
        ? 'Backend responded in degraded state. Check database configuration.'
        : null,
    latencyMs,
    checkedAt: checkedAtIso,
  };
}

export function buildHealthErrorResult(
  detail: string | undefined,
  httpStatus: number | undefined,
  latencyMs: number | null,
  checkedAtIso: string
): HealthCheckResult {
  const fallbackMessage =
    httpStatus === 503
      ? 'Python FastAPI backend is not running on port 8001 in this preview environment. Start it locally to test live API responses.'
      : 'Unable to reach the FastAPI backend at /api/health. Ensure uvicorn is running locally on port 8001.';

  return {
    connectionStatus: 'unavailable',
    data: null,
    errorMessage: detail?.trim() ? detail.trim() : fallbackMessage,
    latencyMs,
    checkedAt: checkedAtIso,
  };
}

export const MILESTONE_ROADMAP: MilestoneItem[] = [
  {
    week: 1,
    title: 'Project Setup & Foundation',
    summary:
      'Monorepo layout, React + TypeScript + Vite shell, FastAPI app, SQLAlchemy setup, /api/health endpoint.',
    status: 'completed',
  },
  {
    week: 2,
    title: 'Dataset Collection & Cleaning',
    summary:
      'PhishTank, OpenPhish, Tranco & UCI ingestion, deduplication, and domain-grouped split pipeline.',
    status: 'completed',
  },
  {
    week: 3,
    title: 'URL Feature Extraction Engine',
    summary:
      '18+ lexical and structural URL features with strict input validation and training/inference parity.',
    status: 'completed',
  },
  {
    week: 4,
    title: 'ML Training & Evaluation',
    summary:
      'Random Forest and XGBoost training, confusion matrix, ROC-AUC evaluation, and Joblib artifacts.',
    status: 'completed',
  },
  {
    week: 5,
    title: 'API, Database & Domain Intel',
    summary:
      'POST /api/scan, SQLite scan history, SSRF-guarded DNS/TLS/WHOIS checks, and risk scoring.',
    status: 'completed',
  },
  {
    week: 6,
    title: 'Interactive Security Dashboard',
    summary:
      'Live URL scanner, explainability breakdowns, scan history filters, CSV export, and Recharts analytics.',
    status: 'completed',
  },
  {
    week: 7,
    title: 'Integration & Security Verification',
    summary:
      'End-to-end API testing, SSRF & malformed-input verification, and frontend integration tests.',
    status: 'completed',
  },
  {
    week: 8,
    title: 'Documentation & Final Demo',
    summary:
      'Methodology report, API documentation, testing report, and university evaluation walkthrough.',
    status: 'completed',
  },
];

export const ENVIRONMENT_CAPABILITIES: EnvironmentCapability[] = [
  {
    component: 'React + TypeScript + Vite UI',
    aiStudioStatus: 'Running on port 3000',
    localStatus: 'npm run dev (port 3000)',
    notes: 'Full interactive frontend and client unit tests run in both environments.',
  },
  {
    component: 'FastAPI + SQLAlchemy Backend',
    aiStudioStatus: 'Source files ready (no pip/uvicorn)',
    localStatus: 'uvicorn app.main:app --port 8001',
    notes: 'Requires local Python 3.11/3.12 virtual environment to execute.',
  },
  {
    component: 'SQLite Database Engine',
    aiStudioStatus: 'Configured in backend/app/database.py',
    localStatus: 'Local phishguard.db file',
    notes: 'Initialized automatically when FastAPI runs locally.',
  },
  {
    component: 'ML Pipeline (Scikit-learn / XGBoost)',
    aiStudioStatus: 'Scheduled for Milestones 2–4',
    localStatus: 'Runs locally via Python venv',
    notes: 'Separated into ml/ directory with domain-grouped splits.',
  },
];
