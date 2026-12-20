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
  onSelectScan: (scanId: number) => void;
}

export function DashboardPage({
  health,
  isRefreshing,
  onRefreshHealth,
  onNavigate,
  onSelectScan,
}: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    if (health.connectionStatus !== 'connected') {
      setStats(null);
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

  const apiStatusClass =
    health.connectionStatus === 'connected'
      ? 'is-success'
      : health.connectionStatus === 'checking'
        ? 'is-info'
        : health.connectionStatus === 'degraded'
          ? 'is-warning'
          : 'is-danger';

  const dbMetricValue =
    health.data?.database_status ?? 'SQLite Configured';

  const mlMetricValue =
    health.data?.ml_engine_status === 'ready'
      ? '2 / 2 Ready'
      : 'Not Trained';

  const mlStatusClass =
    health.data?.ml_engine_status === 'ready'
      ? 'is-success'
      : 'is-warning';

  return (
    <main className="pg-dashboard">
      {/* Dashboard introduction */}
      <section className="pg-dashboard-header">
        <div>
          <div className="pg-eyebrow">
            <span className="pg-eyebrow-indicator" />
            SECURITY OPERATIONS CENTER
          </div>

          <h1 className="pg-dashboard-title">Dashboard Overview</h1>

          <p className="pg-dashboard-description">
            Monitor platform health, machine learning services, and URL threat
            detection activity from one central workspace.
          </p>
        </div>

        <div className="pg-dashboard-header-meta">
          <span className="pg-live-indicator">
            <span />
            Platform Monitor
          </span>
        </div>
      </section>

      {/* Platform metrics */}
      <section
        aria-label="Platform Foundation Summary"
        className="pg-metrics-grid"
      >
        <article className="pg-metric-card">
          <div className="pg-metric-top">
            <span className="pg-metric-label">Total URLs Scanned</span>
            <span className="pg-metric-icon is-blue">
              <span aria-hidden="true">↗</span>
            </span>
          </div>

          <p className="pg-metric-value">
            {stats ? stats.total_scans.toLocaleString() : '—'}
          </p>

          <div className="pg-metric-footer">
            <span className="pg-metric-dot is-blue" />
            <span>Persistent SQLite scan log</span>
          </div>
        </article>

        <article className="pg-metric-card">
          <div className="pg-metric-top">
            <span className="pg-metric-label">FastAPI Service</span>
            <span className={`pg-metric-icon ${apiStatusClass}`}>
              <span aria-hidden="true">⌘</span>
            </span>
          </div>

          <p className={`pg-metric-value ${apiStatusClass}`}>
            {apiMetricValue}
          </p>

          <div className="pg-metric-footer">
            <span className={`pg-metric-dot ${apiStatusClass}`} />
            <span className="pg-metric-monospace">GET /api/health</span>
          </div>
        </article>

        <article className="pg-metric-card">
          <div className="pg-metric-top">
            <span className="pg-metric-label">Database Layer</span>
            <span className="pg-metric-icon is-info">
              <span aria-hidden="true">▤</span>
            </span>
          </div>

          <p className="pg-metric-value pg-metric-value-compact">
            {dbMetricValue}
          </p>

          <div className="pg-metric-footer">
            <span className="pg-metric-dot is-info" />
            <span>SQLAlchemy 2.0 · SQLite</span>
          </div>
        </article>

        <article className="pg-metric-card">
          <div className="pg-metric-top">
            <span className="pg-metric-label">Trained ML Models</span>
            <span className={`pg-metric-icon ${mlStatusClass}`}>
              <span aria-hidden="true">◈</span>
            </span>
          </div>

          <p className={`pg-metric-value ${mlStatusClass}`}>
            {mlMetricValue}
          </p>

          <div className="pg-metric-footer">
            <span className={`pg-metric-dot ${mlStatusClass}`} />
            <span>Random Forest &amp; XGBoost ensemble</span>
          </div>
        </article>
      </section>

      {/* Recent scans */}
      {stats && stats.recent_scans.length > 0 && (
        <section
          aria-labelledby="recent-scans-heading"
          className="pg-panel"
        >
          <div className="pg-panel-header">
            <div>
              <div className="pg-section-kicker">ACTIVITY MONITOR</div>
              <h2 id="recent-scans-heading" className="pg-panel-title">
                Recent Scans
              </h2>
              <p className="pg-panel-description">
                {stats.phishing_detected} phishing ·{' '}
                {stats.suspicious_detected} suspicious ·{' '}
                {stats.legitimate_detected} legitimate detected overall
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="pg-text-link"
            >
              <span>Full History</span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>

          <div className="pg-recent-list">
            {stats.recent_scans.map((scan) => {
              const riskClass =
                scan.risk_category === 'High'
                  ? 'is-danger'
                  : scan.risk_category === 'Medium'
                    ? 'is-warning'
                    : 'is-success';

              return (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => onSelectScan(scan.id)}
                  className="pg-recent-row w-full text-left"
                  title={`Open scan result for ${scan.url}`}
                >
                  <div className="pg-recent-url">
                    <span className="pg-recent-url-indicator" />
                    <span title={scan.url}>{truncateUrl(scan.url)}</span>
                  </div>

                  <div className="pg-recent-meta">
                    <span className={`pg-risk-score ${riskClass}`}>
                      {scan.risk_score.toFixed(0)}
                      <span>/100</span>
                    </span>

                    <span className="pg-recent-time">
                      {formatScanTime(scan.created_at)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Health status */}
      <section className="pg-health-section" aria-label="System health">
        <HealthStatusPanel
          health={health}
          isRefreshing={isRefreshing}
          onRetry={onRefreshHealth}
        />
      </section>

      {/* Environment and roadmap */}
      <div className="pg-dashboard-lower-grid">
        {/* Environment execution matrix */}
        <section
          aria-labelledby="env-matrix-heading"
          className="pg-panel pg-environment-panel"
        >
          <div className="pg-panel-header">
            <div>
              <div className="pg-section-kicker">INFRASTRUCTURE</div>
              <h2 id="env-matrix-heading" className="pg-panel-title">
                Environment Execution Matrix
              </h2>
              <p className="pg-panel-description">
                Runtime capabilities across Google AI Studio and local setup
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="pg-text-link"
            >
              <span>Setup Guide</span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>

          <div className="pg-table-wrapper">
            <table className="pg-environment-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>AI Studio Container</th>
                  <th>Local Development</th>
                </tr>
              </thead>

              <tbody>
                {ENVIRONMENT_CAPABILITIES.map((row) => (
                  <tr key={row.component}>
                    <td>
                      <span className="pg-table-component">
                        {row.component}
                      </span>
                      <span className="pg-table-notes">{row.notes}</span>
                    </td>

                    <td>
                      <span className="pg-table-status">
                        {row.aiStudioStatus}
                      </span>
                    </td>

                    <td>
                      <span className="pg-table-local">
                        {row.localStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Milestone roadmap */}
        <section
          aria-labelledby="roadmap-heading"
          className="pg-panel pg-roadmap-panel"
        >
          <div className="pg-panel-header">
            <div>
              <div className="pg-section-kicker">PROJECT PROGRESS</div>
              <h2 id="roadmap-heading" className="pg-panel-title">
                Eight-Week Milestone Plan
              </h2>
              <p className="pg-panel-description">
                Sequential engineering schedule
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="pg-text-link"
            >
              <span>Open Scanner</span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>

          <ol className="pg-roadmap-list">
            {MILESTONE_ROADMAP.map((item) => {
              const statusLabel =
                item.status === 'completed'
                  ? 'Completed'
                  : item.status === 'next'
                    ? 'Next'
                    : 'Planned';

              const statusClass =
                item.status === 'completed'
                  ? 'is-success'
                  : item.status === 'next'
                    ? 'is-info'
                    : 'is-muted';

              return (
                <li key={item.week} className="pg-roadmap-item">
                  <div className="pg-roadmap-marker">
                    <span>{String(item.week).padStart(2, '0')}</span>
                  </div>

                  <div className="pg-roadmap-content">
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                  </div>

                  <span className={`pg-roadmap-status ${statusClass}`}>
                    <span />
                    {statusLabel}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </main>
  );
}
