import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Download,
  Globe,
  ListChecks,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  Upload,
} from 'lucide-react';
import { ApiError, scanBulkUrls, scanUrl } from '../services/api';
import type { BulkScanResponse, ScanResult } from '../types/api';
import {
  MAX_BULK_URLS,
  buildBulkCsv,
  parseBulkUrls,
  sortBulkResults,
} from '../utils/bulkScan';
import {
  classificationBadgeClasses,
  classificationLabel,
  truncateUrl,
} from '../utils/risk';

interface ScannerPageProps {
  onScanComplete: (scan: ScanResult) => void;
}

const EXAMPLE_URLS = [
  'https://www.wikipedia.org/',
  'http://paypal-verify.account-secure.evil-host.tk/login/confirm?id=123',
  'http://192.168.1.1:8080/secure/update/billing.php',
];

type ScannerMode = 'single' | 'bulk';

export function ScannerPage({ onScanComplete }: ScannerPageProps) {
  const [mode, setMode] = useState<ScannerMode>('single');
  const [url, setUrl] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkResult, setBulkResult] = useState<BulkScanResponse | null>(null);
  const [includeIntel, setIncludeIntel] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bulkResultsRef = useRef<HTMLElement>(null);

  const bulkUrls = useMemo(() => parseBulkUrls(bulkText), [bulkText]);
  const sortedResults = useMemo(
    () => (bulkResult ? sortBulkResults(bulkResult.results) : []),
    [bulkResult]
  );

  useEffect(() => {
    if (bulkResult) {
      bulkResultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [bulkResult]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!url.trim() || isScanning) return;
    setIsScanning(true);
    setError(null);
    try {
      onScanComplete(await scanUrl(url.trim(), includeIntel));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unexpected error while scanning the URL.'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleBulkSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isScanning) return;
    if (bulkUrls.length === 0) {
      setError('Paste at least one URL, one per line.');
      return;
    }
    if (bulkUrls.length > MAX_BULK_URLS) {
      setError(
        `Bulk scan accepts up to ${MAX_BULK_URLS} URLs at a time; you pasted ${bulkUrls.length}.`
      );
      return;
    }
    setIsScanning(true);
    setError(null);
    setBulkResult(null);
    try {
      setBulkResult(await scanBulkUrls(bulkUrls, includeIntel));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unexpected error during the bulk scan.'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setBulkText(await file.text());
      setBulkResult(null);
      setError(null);
    } catch {
      setError('That file could not be read. Use a .txt or .csv file.');
    }
  };

  const downloadBulkCsv = () => {
    if (!bulkResult) return;
    const blob = new Blob([buildBulkCsv(sortedResults)], {
      type: 'text/csv;charset=utf-8',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'phishguard_bulk_scan.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const intelOption = (
    <label className="pg-intel-option">
      <input
        type="checkbox"
        checked={includeIntel}
        onChange={(event) => setIncludeIntel(event.target.checked)}
      />
      <span className="pg-intel-content">
        <strong>Include domain intelligence</strong>
        <small>
          Optional SSRF-guarded DNS, TLS certificate, and WHOIS checks. No
          page fetching or redirect following; private and loopback addresses
          are blocked.
        </small>
      </span>
      <span className="pg-optional-tag">OPTIONAL</span>
    </label>
  );

  const errorBox = error && (
    <div className="pg-scanner-error" role="alert">
      <ShieldAlert aria-hidden="true" />
      <span>{error}</span>
    </div>
  );

  return (
    <main className="pg-scanner">
      <header className="pg-scanner-header">
        <div className="pg-eyebrow">
          <span className="pg-eyebrow-indicator" />
          THREAT ANALYSIS
        </div>
        <h1>URL Security Scanner</h1>
        <p>
          Analyze suspicious links using machine learning and domain
          intelligence.
        </p>
      </header>

      <section className="pg-scanner-panel">
        <div className="pg-scanner-heading">
          <span className="pg-scanner-icon">
            <ShieldCheck />
          </span>
          <div>
            <h2>{mode === 'single' ? 'Analyze a URL' : 'Bulk URL Scanner'}</h2>
            <p>
              {mode === 'single'
                ? 'Submit a URL to evaluate its potential security risk.'
                : `Scan up to ${MAX_BULK_URLS} URLs at once — results are saved to history.`}
            </p>
          </div>
        </div>

        <div
          className="mb-5 grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-[#0B1120] p-1"
          role="tablist"
          aria-label="Scanner mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'single'}
            onClick={() => setMode('single')}
            className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${mode === 'single'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-slate-800'
              }`}
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            Single URL
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'bulk'}
            onClick={() => setMode('bulk')}
            className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${mode === 'bulk'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-slate-800'
              }`}
          >
            <ListChecks className="h-4 w-4" aria-hidden="true" />
            Bulk Scan
          </button>
        </div>

        <div className="pg-scanner-notice">
          <ShieldCheck aria-hidden="true" />
          <p>
            Analysis uses 26 lexical and structural URL features with a trained
            Random Forest + XGBoost ensemble. URLs are{' '}
            <strong>never visited, rendered, or executed.</strong>
          </p>
        </div>

        {mode === 'single' ? (
          <form onSubmit={handleSubmit} className="pg-scanner-form">
            <label htmlFor="scan-url">URL TO ANALYZE</label>
            <div className="pg-url-input">
              <Globe aria-hidden="true" />
              <input
                id="scan-url"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://example.com/login"
              />
              {url && (
                <button
                  type="button"
                  onClick={() => setUrl('')}
                  aria-label="Clear URL"
                >
                  ×
                </button>
              )}
            </div>
            {intelOption}
            {errorBox}
            <button
              type="submit"
              disabled={!url.trim() || isScanning}
              className="pg-scan-button"
            >
              {isScanning ? (
                <>
                  <Loader2 className="pg-spin" />
                  Analyzing URL...
                </>
              ) : (
                <>
                  <ShieldCheck />
                  Scan URL
                  <ArrowRight className="pg-scan-arrow" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleBulkSubmit} className="pg-scanner-form">
            <label htmlFor="bulk-urls">
              URLS TO ANALYZE — ONE PER LINE ({bulkUrls.length}/
              {MAX_BULK_URLS})
            </label>
            <textarea
              id="bulk-urls"
              value={bulkText}
              onChange={(event) => setBulkText(event.target.value)}
              placeholder={
                'https://example.com\nhttp://suspicious-login.example.tk/verify\n192.168.1.1:8080/login'
              }
              rows={8}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-4 py-3 font-mono text-sm text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload .txt / .csv
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,text/plain,text/csv"
                onChange={(event) => void handleFile(event)}
                className="hidden"
                aria-label="Upload a text or CSV file of URLs"
              />
              {bulkText && (
                <button
                  type="button"
                  onClick={() => {
                    setBulkText('');
                    setBulkResult(null);
                  }}
                  className="text-xs font-medium text-slate-400 hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>
            {intelOption}
            {errorBox}
            <button
              type="submit"
              disabled={bulkUrls.length === 0 || isScanning}
              className="pg-scan-button"
            >
              {isScanning ? (
                <>
                  <Loader2 className="pg-spin" />
                  Scanning {bulkUrls.length} URLs...
                </>
              ) : (
                <>
                  <ListChecks />
                  Scan {bulkUrls.length || ''} URLs
                  <ArrowRight className="pg-scan-arrow" />
                </>
              )}
            </button>
          </form>
        )}
      </section>

      {mode === 'bulk' && bulkResult && (
        <section ref={bulkResultsRef} className="scroll-mt-6 rounded-xl border border-slate-800 bg-[#111827] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Bulk Results
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {bulkResult.succeeded} scanned · {bulkResult.failed} failed ·
                sorted by risk, highest first
              </p>
            </div>
            <button
              type="button"
              onClick={downloadBulkCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download CSV
            </button>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-3 pr-4">URL</th>
                  <th className="py-3 pr-4">Classification</th>
                  <th className="py-3 pr-4">Risk</th>
                  <th className="py-3 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {sortedResults.map((item, index) => (
                  <tr key={`${item.url}-${index}`} className="align-middle">
                    <td className="max-w-0 py-3.5 pr-4">
                      <span
                        className="block max-w-full truncate font-mono text-xs text-teal-400"
                        title={item.scan?.url ?? item.url}
                      >
                        {truncateUrl(item.scan?.url ?? item.url)}
                      </span>
                      {item.error && (
                        <span className="mt-0.5 block text-xs text-amber-300">
                          {item.error}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4">
                      {item.scan ? (
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${classificationBadgeClasses(item.scan.classification)}`}
                        >
                          {classificationLabel(item.scan.classification)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Failed</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-sm font-semibold tabular-nums text-slate-100">
                      {item.scan ? item.scan.risk_score.toFixed(0) : '—'}
                    </td>
                    <td className="py-3.5 text-right">
                      {item.scan && (
                        <button
                          type="button"
                          onClick={() => onScanComplete(item.scan!)}
                          className="text-xs font-medium text-blue-400 hover:text-blue-300"
                        >
                          View
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {mode === 'single' && (
        <section className="pg-scanner-examples">
          <div className="pg-examples-heading">
            <div>
              <span className="pg-section-kicker">QUICK TEST</span>
              <h2>Try an example</h2>
            </div>
            <span>3 SAMPLE URLS</span>
          </div>
          <div className="pg-example-list">
            {EXAMPLE_URLS.map((example, index) => (
              <button
                key={example}
                type="button"
                onClick={() => setUrl(example)}
                className="pg-example-button"
              >
                <span className="pg-example-number">0{index + 1}</span>
                <span title={example}>{example}</span>
                <ArrowRight aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="pg-scanner-disclaimer">
            Risk estimation only. No automated analyzer can guarantee that a
            website is safe. Always verify the registered domain before
            entering credentials.
          </p>
        </section>
      )}
    </main>
  );
}