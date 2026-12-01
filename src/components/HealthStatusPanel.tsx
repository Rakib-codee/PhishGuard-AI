import { AlertTriangle, CheckCircle2, RefreshCw, Terminal } from 'lucide-react';
import type { HealthCheckResult } from '../types/api';

interface HealthStatusPanelProps {
  health: HealthCheckResult;
  isRefreshing: boolean;
  onRetry: () => void;
}

export function HealthStatusPanel({
  health,
  isRefreshing,
  onRetry,
}: HealthStatusPanelProps) {
  const { connectionStatus, data, errorMessage, latencyMs, checkedAt } = health;

  const formattedCheckTime = checkedAt
    ? new Date(checkedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '—';

  return (
    <section
      aria-labelledby="backend-health-heading"
      className="rounded-xl border border-slate-800 bg-[#111827] p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2
            id="backend-health-heading"
            className="font-display text-lg font-semibold text-slate-100"
          >
            FastAPI Backend Health Check
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Live verification against{' '}
            <code className="font-mono text-xs text-teal-400">
              GET /api/health
            </code>{' '}
            via Axios
          </p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Retry Connection</span>
        </button>
      </div>

      {connectionStatus === 'checking' && (
        <div className="py-6 text-sm text-slate-300">
          Contacting FastAPI backend at <code className="font-mono">/api/health</code>...
        </div>
      )}

      {connectionStatus === 'connected' && data && (
        <div className="mt-5 space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-emerald-400">
                Connected — FastAPI Backend Operational
              </p>
              <p className="mt-0.5 text-sm text-slate-300">
                {data.service} v{data.version} responded cleanly from{' '}
                {data.environment} mode.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-400">Database Status</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-slate-100">
                {data.database_status}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">ML Engine State</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-slate-100">
                {data.ml_engine_status}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Response Latency</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-slate-100 tabular-nums">
                {latencyMs !== null ? `${latencyMs} ms` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Last Verified</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-slate-100 tabular-nums">
                {formattedCheckTime}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {(connectionStatus === 'unavailable' || connectionStatus === 'degraded') && (
        <div className="mt-5 space-y-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-amber-400">
                {connectionStatus === 'degraded'
                  ? 'Backend Degraded — Database Check Failed'
                  : 'FastAPI Backend Offline in Current Environment'}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                {errorMessage}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#0B1120] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Terminal className="h-4 w-4 text-teal-400" aria-hidden="true" />
              <span>Run Python FastAPI Backend Locally</span>
            </div>
            <pre className="mt-2.5 overflow-x-auto font-mono text-xs leading-relaxed text-slate-300">
              <code>
                cd backend && python -m venv .venv && source .venv/bin/activate
                {'\n'}pip install -r requirements.txt && uvicorn app.main:app --reload --port 8001
              </code>
            </pre>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums">
              <span>Last check: {formattedCheckTime}</span>
              <span aria-hidden="true">·</span>
              <span>
                Proxy target: <code className="font-mono text-slate-300">127.0.0.1:8001</code>
              </span>
              {latencyMs !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Elapsed: {latencyMs} ms</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
