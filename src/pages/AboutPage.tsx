export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
        <p className="text-xs font-medium text-teal-400">
          University Cybersecurity &amp; ML Engineering Project · 8-Week Timeline
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-slate-100">
          PhishGuard AI Platform
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          PhishGuard AI analyzes submitted URLs to estimate whether a link exhibits
          Legitimate, Suspicious, or Phishing characteristics. The platform separates
          lexical machine learning inference (performed strictly on URL structure without
          visiting the target website) from optional, SSRF-hardened domain intelligence checks.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          No automated analyzer can guarantee that a website is safe. PhishGuard AI reports
          interpretable risk indicators, uncertainty states, and precautionary guidance.
        </p>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
        <h3 className="font-display text-lg font-semibold text-slate-100">
          Modular System Architecture
        </h3>
        <pre className="mt-4 overflow-x-auto rounded-lg border border-slate-800 bg-[#0B1120] p-4 font-mono text-xs leading-relaxed text-slate-300">
{`USER
  |
  v
REACT + TYPESCRIPT + VITE FRONTEND (Port 3000)
  |
  v  (Axios REST API /api/*)
FASTAPI REST API (Port 8001)
  |
  +-----------------------+
  |                       |
  v                       v
URL FEATURE ENGINE   DOMAIN INTELLIGENCE (Optional)
  |                       |
  v                       v
ML CLASSIFICATION    DNS / TLS / WHOIS
  |                       |
  +-----------+-----------+
              |
              v
       RISK ASSESSMENT (0-100)
              |
              v
       EXPLANATION ENGINE
              |
              v
      SQLITE / POSTGRESQL`}
        </pre>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Technology Stack
          </h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Frontend</dt>
              <dd className="text-right text-slate-200">
                React 19, TypeScript, Vite, Tailwind, Axios, Recharts
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Backend</dt>
              <dd className="text-right text-slate-200">
                Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Uvicorn
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">ML Engine</dt>
              <dd className="text-right text-slate-200">
                Scikit-learn, XGBoost, Pandas, NumPy, Joblib
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-400">Storage</dt>
              <dd className="text-right text-slate-200">
                SQLite (dev) · PostgreSQL-compatible
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Security Controls
          </h3>
          <ul className="mt-4 space-y-2 text-sm text-slate-300">
            <li>· Submitted websites are never visited, rendered, or executed</li>
            <li>· Restrictive CORS origins configured via environment settings</li>
            <li>· Parameterized SQLAlchemy queries and centralized error handling</li>
            <li>· SSRF, private-IP, and redirect restrictions for Milestone 5 lookups</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
