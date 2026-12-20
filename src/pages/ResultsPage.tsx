import { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  Loader2,
  Minus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ApiError, fetchScanDetail } from '../services/api';
import type { ScanResult } from '../types/api';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import { RiskGauge } from '../components/RiskGauge';
import {
  classificationBadgeClasses,
  classificationLabel,
  formatFeatureName,
  formatProbability,
  formatScanTime,
} from '../utils/risk';

interface ResultsPageProps {
  scan: ScanResult | null;
  scanId: number | null;
  onNewScan: () => void;
}

function DomainIntelSection({ scan }: { scan: ScanResult }) {
  const intel = scan.domain_intel;
  if (!intel) {
    return (
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <h3 className="font-display text-base font-semibold text-slate-100">
          Domain Intelligence
        </h3>
        <p className="mt-2 text-sm text-slate-400">
          Not requested for this scan. Re-run the scan with domain intelligence
          enabled to include SSRF-guarded DNS, TLS, and WHOIS metadata.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
      <h3 className="font-display text-base font-semibold text-slate-100">
        Domain Intelligence
        <span
          className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
            intel.status === 'completed'
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-amber-500/15 text-amber-400'
          }`}
        >
          {intel.status}
        </span>
      </h3>
      {intel.error && (
        <p className="mt-2 text-sm text-amber-300">{intel.error}</p>
      )}
      {intel.status === 'completed' && (
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-400">Resolved Addresses</dt>
            <dd className="mt-1 font-mono text-xs text-slate-200">
              {intel.resolved_addresses?.join(', ') || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">TLS Certificate</dt>
            <dd className="mt-1 text-xs text-slate-200">
              {intel.tls_available
                ? `${intel.tls_issuer ?? 'Unknown issuer'} · expires in ${intel.tls_days_until_expiry ?? '?'} days`
                : 'Not available'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Domain Age</dt>
            <dd className="mt-1 font-mono text-xs text-slate-200 tabular-nums">
              {intel.domain_age_days != null
                ? `${intel.domain_age_days.toLocaleString()} days`
                : 'Unknown (WHOIS unavailable)'}
            </dd>
          </div>
        </dl>
      )}
      {intel.findings.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-sm text-slate-300">
          {intel.findings.map((finding) => (
            <li key={finding} className="flex items-start gap-2.5">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
                aria-hidden="true"
              />
              <span>{finding}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ResultsPage({ scan, scanId, onNewScan }: ResultsPageProps) {
  const [loadedScan, setLoadedScan] = useState<ScanResult | null>(scan);
  const [isLoading, setIsLoading] = useState(!scan && scanId !== null);
  const [error, setError] = useState<string | null>(null);
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (scan) {
      setLoadedScan(scan);
      setIsLoading(false);
      setError(null);
      return;
    }
    if (scanId === null) {
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    fetchScanDetail(scanId)
      .then((result) => {
        if (!cancelled) {
          setLoadedScan(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Scan details could not be loaded.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [scan, scanId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-sm text-slate-300">
        <Loader2 className="h-5 w-5 animate-spin text-blue-400" aria-hidden="true" />
        <span>Loading scan analysis...</span>
      </div>
    );
  }

  if (error) {
    return <BackendOfflineNotice message={error} />;
  }

  if (!loadedScan) {
    return (
      <section className="mx-auto max-w-4xl rounded-xl border border-slate-800 bg-[#111827] p-8 text-center">
        <ShieldCheck
          className="mx-auto h-10 w-10 text-slate-600"
          aria-hidden="true"
        />
        <h2 className="mt-4 font-display text-xl font-semibold text-slate-100">
          No Scan Selected
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Run a new URL scan or pick a record from the scan history.
        </p>
        <button
          type="button"
          onClick={onNewScan}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <span>Open URL Scanner</span>
        </button>
      </section>
    );
  }

  const copySummary = async () => {
    const summary = [
      `PhishGuard AI scan #${loadedScan.id}`,
      `URL: ${loadedScan.url}`,
      `Domain: ${loadedScan.domain}`,
      `Classification: ${classificationLabel(loadedScan.classification)}`,
      `Risk score: ${loadedScan.risk_score.toFixed(0)}/100 (${loadedScan.risk_category})`,
      `Phishing probability: ${formatProbability(loadedScan.phishing_probability)}`,
      'Risk estimate only — no automated scan can guarantee a site is safe.',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const downloadReport = () => {
    const blob = new Blob([JSON.stringify(loadedScan, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `phishguard_scan_${loadedScan.id}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const featureEntries = Object.entries(loadedScan.features);
  const visibleFeatures = showAllFeatures
    ? featureEntries
    : featureEntries.slice(0, 12);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${classificationBadgeClasses(loadedScan.classification)}`}
              >
                {loadedScan.classification === 'phishing' ? (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {classificationLabel(loadedScan.classification)}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                Scanned {formatScanTime(loadedScan.created_at)}
              </span>
            </div>
            <p className="mt-3 flex items-start gap-2 break-all font-mono text-sm text-teal-400">
              <Globe className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{loadedScan.url}</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Registered domain:{' '}
              <span className="font-mono text-slate-300">{loadedScan.domain}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copySummary()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {copied ? 'Copied!' : 'Copy summary'}
              </button>
              <button
                type="button"
                onClick={downloadReport}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download report (JSON)
              </button>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4">
                <dt className="text-xs text-slate-400">Ensemble Probability</dt>
                <dd className="mt-1 font-display text-xl font-bold text-slate-100 tabular-nums">
                  {formatProbability(loadedScan.phishing_probability)}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4">
                <dt className="text-xs text-slate-400">Random Forest</dt>
                <dd className="mt-1 font-display text-xl font-bold text-slate-100 tabular-nums">
                  {formatProbability(loadedScan.random_forest_probability)}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1120] p-4">
                <dt className="text-xs text-slate-400">XGBoost</dt>
                <dd className="mt-1 font-display text-xl font-bold text-slate-100 tabular-nums">
                  {formatProbability(loadedScan.xgboost_probability)}
                </dd>
              </div>
            </dl>
          </div>

          <RiskGauge
            riskScore={loadedScan.risk_score}
            riskCategory={loadedScan.risk_category}
          />
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <h3 className="font-display text-base font-semibold text-slate-100">
          Why this score? — Feature Attribution
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Top contributing URL features ranked by trained model importance
        </p>
        <ul className="mt-4 space-y-3">
          {loadedScan.explanation.map((item) => (
            <li
              key={item.feature}
              className="flex items-start gap-3 rounded-lg border border-slate-800 bg-[#0B1120] p-3.5"
            >
              {item.direction === 'raises_risk' ? (
                <ArrowUpRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
                  aria-hidden="true"
                />
              ) : item.direction === 'lowers_risk' ? (
                <ArrowDownRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <Minus
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-200">
                  {formatFeatureName(item.feature)}
                  <span className="ml-2 font-mono text-xs text-slate-500 tabular-nums">
                    value {item.value} · importance {(item.importance * 100).toFixed(1)}%
                  </span>
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  {item.explanation}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <DomainIntelSection scan={loadedScan} />

      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <h3 className="font-display text-base font-semibold text-slate-100">
          Security Guidance
        </h3>
        <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
          {loadedScan.guidance.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Extracted Feature Vector ({featureEntries.length} features)
          </h3>
          <button
            type="button"
            onClick={() => setShowAllFeatures((prev) => !prev)}
            className="text-xs font-medium text-blue-400 hover:text-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            {showAllFeatures ? 'Show fewer' : 'Show all'}
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleFeatures.map(([name, value]) => (
            <div
              key={name}
              className="rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2.5"
            >
              <p className="truncate text-xs text-slate-400">
                {formatFeatureName(name)}
              </p>
              <p className="mt-0.5 font-mono text-sm font-medium text-slate-100 tabular-nums">
                {Number.isInteger(value) ? value : value.toFixed(3)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
