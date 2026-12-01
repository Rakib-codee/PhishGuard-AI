import { ArrowRight } from 'lucide-react';
import { HealthStatusPanel } from '../components/HealthStatusPanel';
import type { HealthCheckResult, PageId } from '../types/api';
import {
  ENVIRONMENT_CAPABILITIES,
  MILESTONE_ROADMAP,
} from '../utils/healthStatus';

interface DashboardPageProps {
  health: HealthCheckResult;
  isRefreshing: boolean;
  onRefreshHealth: () => void;
  onNavigate: (page: PageId) => void;
}

export function DashboardPage({
  health,
  isRefreshing,
  onRefreshHealth,
  onNavigate,
}: DashboardPageProps) {
  const apiMetricValue =
    health.connectionStatus === 'connected'
      ? 'Connected'
      : health.connectionStatus === 'checking'
        ? 'Checking'
        : health.connectionStatus === 'degraded'
          ? 'Degraded'
          : 'Offline';

  const dbMetricValue =
    health.data?.database_status ?? 'SQLite Configured';

  return (
    <div className="space-y-8">
      <section
        aria-label="Platform Foundation Summary"
        className="grid grid-cols-1 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-[#111827] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Active Milestone</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-100 tabular-nums">
            Week 1 / 8
          </p>
          <p className="mt-1 text-xs text-teal-400">
            Foundation &amp; Health API
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-slate-800 lg:border-l-0">
          <p className="text-xs font-medium text-slate-400">FastAPI Service</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-100">
            {apiMetricValue}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-400">
            GET /api/health
          </p>
        </div>

        <div className="p-5 sm:border-t sm:border-slate-800 lg:border-t-0">
          <p className="text-xs font-medium text-slate-400">Database Layer</p>
          <p className="mt-2 font-display text-xl font-bold text-slate-100">
            {dbMetricValue}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            SQLAlchemy 2.0 · SQLite
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-t sm:border-slate-800 lg:border-l-0 lg:border-t-0">
          <p className="text-xs font-medium text-slate-400">Trained ML Models</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-100 tabular-nums">
            0 / 2
          </p>
          <p className="mt-1 text-xs text-slate-400">
            RF &amp; XGBoost in Week 4
          </p>
        </div>
      </section>

      <HealthStatusPanel
        health={health}
        isRefreshing={isRefreshing}
        onRetry={onRefreshHealth}
      />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <section
          aria-labelledby="env-matrix-heading"
          className="rounded-xl border border-slate-800 bg-[#111827] p-6 xl:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h2
                id="env-matrix-heading"
                className="font-display text-lg font-semibold text-slate-100"
              >
                Environment Execution Matrix
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Verified runtime capabilities in Google AI Studio vs. local setup
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              <span>Setup Instructions</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-3 pr-4">Component</th>
                  <th className="py-3 pr-4">AI Studio Container</th>
                  <th className="py-3">Local Development</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {ENVIRONMENT_CAPABILITIES.map((row) => (
                  <tr key={row.component} className="align-top">
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-100">
                        {row.component}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {row.notes}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300">
                      {row.aiStudioStatus}
                    </td>
                    <td className="py-3.5 font-mono text-xs text-teal-400">
                      {row.localStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="roadmap-heading"
          className="rounded-xl border border-slate-800 bg-[#111827] p-6 xl:col-span-5"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h2
                id="roadmap-heading"
                className="font-display text-lg font-semibold text-slate-100"
              >
                Eight-Week Milestone Plan
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Sequential engineering schedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              <span>Scanner Shell</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <ol className="mt-4 divide-y divide-slate-800/80">
            {MILESTONE_ROADMAP.map((item) => {
              const statusLabel =
                item.status === 'completed'
                  ? 'Completed'
                  : item.status === 'next'
                    ? 'Next'
                    : 'Planned';
              const statusColor =
                item.status === 'completed'
                  ? 'text-emerald-400'
                  : item.status === 'next'
                    ? 'text-blue-400'
                    : 'text-slate-500';

              return (
                <li
                  key={item.week}
                  className="flex items-start justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100">
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        0{item.week}.
                      </span>{' '}
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                      {item.summary}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-medium whitespace-nowrap ${statusColor}`}
                  >
                    {statusLabel}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
