import { ArrowLeft, Lock } from 'lucide-react';
import type { PageId } from '../types/api';

interface MilestoneSpec {
  title: string;
  targetWeek: string;
  endpoint: string;
  description: string;
  plannedDeliverables: string[];
}

const MILESTONE_SPECS: Record<
  Exclude<PageId, 'dashboard' | 'about'>,
  MilestoneSpec
> = {
  scanner: {
    title: 'URL Scanner Module',
    targetWeek: 'Weeks 3–5 (Milestones 3 & 5)',
    endpoint: 'POST /api/scan',
    description:
      'Interactive URL submission with strict syntax validation, safe normalization, lexical feature extraction, and optional SSRF-guarded domain intelligence. PhishGuard AI never auto-visits or executes submitted URLs.',
    plannedDeliverables: [
      'Syntax validation and safe normalization for HTTP, HTTPS, IP-based URLs, and query parameters',
      '18+ lexical & structural URL features extracted without network requests to the target',
      'Random Forest and XGBoost risk classification with 0–100 risk score output',
      'Explicit uncertainty handling when domain intelligence is unavailable',
    ],
  },
  results: {
    title: 'Scan Results & Explainability',
    targetWeek: 'Weeks 5–6 (Milestones 5 & 6)',
    endpoint: 'GET /api/scans/{scan_id}',
    description:
      'Detailed breakdown of an analyzed URL showing predicted classification, risk score (Low 0–29, Medium 30–69, High 70–100), extracted URL features, domain findings, and feature-contribution explanations.',
    plannedDeliverables: [
      'Classification badge paired with explicit risk score and category label',
      'Plain-language feature attribution and SHAP/importance breakdown',
      'Independent DNS, TLS certificate, and WHOIS registration findings',
      'Actionable security precautions without guaranteeing site safety',
    ],
  },
  history: {
    title: 'Persistent Scan History',
    targetWeek: 'Weeks 5–6 (Milestones 5 & 6)',
    endpoint: 'GET /api/scans · DELETE /api/scans/{scan_id} · GET /api/export/csv',
    description:
      'Searchable, filterable, and sortable audit log of URL scan records persisted in SQLite via SQLAlchemy, with record inspection, deletion, and CSV report export.',
    plannedDeliverables: [
      'Full-text URL search and classification filtering (Legitimate, Suspicious, Phishing)',
      'Date sorting, pagination, and individual scan detail inspection',
      'Safe record deletion and CSV export without storing credentials or cookies',
    ],
  },
  analytics: {
    title: 'Security Analytics Dashboard',
    targetWeek: 'Week 6 (Milestone 6)',
    endpoint: 'GET /api/analytics · GET /api/dashboard/stats',
    description:
      'Database-backed Recharts visualizations summarizing scan volume trends, classification breakdown, risk score distributions, and daily scan activity.',
    plannedDeliverables: [
      'Real-time aggregations queried directly from SQLite scan records',
      'Daily scan trend chart and risk category distribution visualizations',
      'Model prediction comparison metrics once models are trained',
    ],
  },
  'model-info': {
    title: 'Model Information & Metrics',
    targetWeek: 'Week 4 (Milestone 4)',
    endpoint: 'GET /api/model/info · GET /api/model/metrics',
    description:
      'Transparent reporting of active Random Forest and XGBoost artifacts, dataset provenance, feature ordering, and held-out test metrics (Accuracy, Precision, Recall, F1, Confusion Matrix, FPR, ROC-AUC).',
    plannedDeliverables: [
      'Domain-grouped stratified dataset split documentation to prevent data leakage',
      'Verified evaluation metrics reported directly from saved Joblib evaluation output',
      'Complete ordered feature schema shared between training and inference',
    ],
  },
};

interface MilestonePlaceholderPageProps {
  pageId: Exclude<PageId, 'dashboard' | 'about'>;
  onBackToDashboard: () => void;
}

export function MilestonePlaceholderPage({
  pageId,
  onBackToDashboard,
}: MilestonePlaceholderPageProps) {
  const spec = MILESTONE_SPECS[pageId];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-blue-400">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scheduled for {spec.targetWeek}</span>
          </span>
          <span aria-hidden="true">·</span>
          <code className="font-mono text-teal-400">{spec.endpoint}</code>
        </div>

        <h2 className="mt-3 font-display text-2xl font-bold text-slate-100">
          {spec.title}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          {spec.description}
        </p>

        <div className="mt-6 border-t border-slate-800 pt-6">
          <h3 className="text-sm font-semibold text-slate-200">
            Planned Capabilities
          </h3>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
            {spec.plannedDeliverables.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
          <p className="text-xs text-slate-400">
            Milestone 1 enforces zero fabricated predictions or placeholder metrics before ML training.
          </p>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Dashboard</span>
          </button>
        </div>
      </section>
    </div>
  );
}
