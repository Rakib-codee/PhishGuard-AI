import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HealthStatusPanel } from '../components/HealthStatusPanel';
import { fetchDashboardStats } from '../services/api';
import type {
  DashboardStats,
  HealthCheckResult,
  PageId,
} from '../types/api';
import {
  ENVIRONMENT_CAPABILITIES,
  MILESTONE_ROADMAP,
} from '../utils/healthStatus';
import { formatScanTime, truncateUrl } from '../utils/risk';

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
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    if (health.connectionStatus !== 'connected') {
      return;
    }
    let cancelled = false;
    fetchDashboardStats()
      .then((result) => {
        if (!cancelled) {
          setStats(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStats(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [health.connectionStatus, health.checkedAt]);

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

  const mlMetricValue =
    health.data?.ml_engine_status === 'ready' ? '2 / 2 Ready' : 'Not Trained';

  return (
    <div className="space-y-8">
      <section
        aria-label="Platform Foundation Summary"
        className="grid grid-cols-1 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-[#111827] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Total URLs Scanned</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-100 tabular-nums">
            {stats ? stats.total_scans.toLocaleString() : '—'}
          </p>
          <p className="mt-1 text-xs text-teal-400">
            Persistent SQLite scan log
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
            {mlMetricValue}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Random Forest &amp; XGBoost ensemble
          </p>
        </div>
      </section>

      {stats && stats.recent_scans.length > 0 && (
        <section
          aria-labelledby="recent-scans-heading"
          className="rounded-xl border border-slate-800 bg-[#111827] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h2
                id="recent-scans-heading"
                className="font-display text-lg font-semibold text-slate-100"
              >
                Recent Scans
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {stats.phishing_detected} phishing · {stats.suspicious_detected} suspicious · {stats.legitimate_detected} legitimate detected overall
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              <span>Full History</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-4 divide-y divide-slate-800/80">
            {stats.recent_scans.map((scan) => (
              <li
                key={scan.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <span className="min-w-0 truncate font-mono text-xs text-teal-400">
                  {truncateUrl(scan.url)}
                </span>
                <span className="flex shrink-0 items-center gap-3 text-xs">
                  <span
                    className={
                      scan.risk_category === 'High'
                        ? 'font-semibold text-red-400'
                        : scan.risk_category === 'Medium'
                          ? 'font-semibold text-amber-400'
                          : 'font-semibold text-emerald-400'
                    }
                  >
                    {scan.risk_score.toFixed(0)}/100
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {formatScanTime(scan.created_at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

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
