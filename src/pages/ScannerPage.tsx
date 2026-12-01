import { useState } from 'react';
import type { FormEvent } from 'react';
import { Globe, Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ApiError, scanUrl } from '../services/api';
import type { ScanResult } from '../types/api';

interface ScannerPageProps {
  onScanComplete: (scan: ScanResult) => void;
}

const EXAMPLE_URLS = [
  'https://www.wikipedia.org/',
  'http://paypal-verify.account-secure.evil-host.tk/login/confirm?id=123',
  'http://192.168.1.1:8080/secure/update/billing.php',
];

export function ScannerPage({ onScanComplete }: ScannerPageProps) {
  const [url, setUrl] = useState('');
  const [includeIntel, setIncludeIntel] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!url.trim() || isScanning) {
      return;
    }
    setIsScanning(true);
    setError(null);
    try {
      const result = await scanUrl(url.trim(), includeIntel);
      onScanComplete(result);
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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-slate-100">
          Analyze a URL
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
          PhishGuard AI extracts 26 lexical and structural features from the URL
          and classifies it with a trained Random Forest + XGBoost ensemble.
          Submitted URLs are <strong className="text-slate-100">never visited, rendered, or executed</strong> —
          analysis is performed on the URL string only.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="scan-url"
              className="mb-2 block text-xs font-medium text-slate-400"
            >
              URL to analyze
            </label>
            <div className="relative">
              <Globe
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="scan-url"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://example.com/login"
                className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-3 pl-10 pr-4 font-mono text-sm text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-800 bg-[#0B1120] p-3.5">
            <input
              type="checkbox"
              checked={includeIntel}
              onChange={(event) => setIncludeIntel(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
            />
            <span>
              <span className="block text-sm font-medium text-slate-200">
                Include domain intelligence (optional)
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                SSRF-guarded DNS, TLS certificate, and WHOIS metadata checks.
                Never fetches page content, never follows redirects, and blocks
                private/loopback address ranges.
              </span>
            </span>
          </label>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-300"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!url.trim() || isScanning}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            {isScanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing URL...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Scan URL</span>
              </>
            )}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <h3 className="text-sm font-semibold text-slate-200">
          Try an example
        </h3>
        <div className="mt-3 flex flex-col gap-2">
          {EXAMPLE_URLS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setUrl(example)}
              className="truncate rounded-lg border border-slate-800 bg-[#0B1120] px-4 py-2.5 text-left font-mono text-xs text-teal-400 transition-colors hover:border-slate-700 hover:bg-slate-800/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {example}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Risk estimator only. No automated analyzer can guarantee that a
          website is safe — always verify the registered domain before entering
          credentials.
        </p>
      </section>
    </div>
  );
}
