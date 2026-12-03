import { useState } from 'react';
import type { FormEvent } from 'react';
import { Globe, Loader2, ShieldAlert, ShieldCheck, ArrowRight } from 'lucide-react';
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

  return (
    <main className="pg-scanner">
      <header className="pg-scanner-header">
        <div className="pg-eyebrow">
          <span className="pg-eyebrow-indicator" />
          THREAT ANALYSIS
        </div>
        <h1>URL Security Scanner</h1>
        <p>Analyze suspicious links using machine learning and domain intelligence.</p>
      </header>

      <section className="pg-scanner-panel">
        <div className="pg-scanner-heading">
          <span className="pg-scanner-icon"><ShieldCheck /></span>
          <div>
            <h2>Analyze a URL</h2>
            <p>Submit a URL to evaluate its potential security risk.</p>
          </div>
        </div>

        <div className="pg-scanner-notice">
          <ShieldCheck aria-hidden="true" />
          <p>
            Analysis uses 26 lexical and structural URL features with a trained
            Random Forest + XGBoost ensemble. URLs are <strong>never visited,
            rendered, or executed.</strong>
          </p>
        </div>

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
              <button type="button" onClick={() => setUrl('')} aria-label="Clear URL">
                ×
              </button>
            )}
          </div>

          <label className="pg-intel-option">
            <input
              type="checkbox"
              checked={includeIntel}
              onChange={(event) => setIncludeIntel(event.target.checked)}
            />
            <span className="pg-intel-content">
              <strong>Include domain intelligence</strong>
              <small>
                Optional SSRF-guarded DNS, TLS certificate, and WHOIS checks.
                No page fetching or redirect following; private and loopback
                addresses are blocked.
              </small>
            </span>
            <span className="pg-optional-tag">OPTIONAL</span>
          </label>

          {error && (
            <div className="pg-scanner-error" role="alert">
              <ShieldAlert aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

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
      </section>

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
          website is safe. Always verify the registered domain before entering
          credentials.
        </p>
      </section>
    </main>
  );
}
