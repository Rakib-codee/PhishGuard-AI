export function AboutPage() {
  const technologies = [
    ['Frontend', 'React 19, TypeScript, Vite, Tailwind, Axios, Recharts'],
    ['Backend', 'Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Uvicorn'],
    ['ML Engine', 'Scikit-learn, XGBoost, Pandas, NumPy, Joblib'],
    ['Storage', 'SQLite (dev) · PostgreSQL-compatible'],
  ];

  const securityControls = [
    'Submitted websites are never visited, rendered, or executed.',
    'Restrictive CORS origins configured via environment settings.',
    'Parameterized SQLAlchemy queries and centralized error handling.',
    'SSRF, private-IP, and redirect restrictions for Milestone 5 lookups.',
  ];

  return (
    <main className="pg-about">
      <header className="pg-about-header">
        <div className="pg-eyebrow">
          <span className="pg-eyebrow-indicator" />
          PROJECT DOCUMENTATION
        </div>
        <h1 className="pg-about-title">About PhishGuard AI</h1>
        <p className="pg-about-subtitle">
          Platform overview, system architecture, technologies, and security
          implementation.
        </p>
      </header>

      <section className="pg-about-hero">
        <div className="pg-about-hero-top">
          <span className="pg-about-tag">CYBERSECURITY &amp; ML ENGINEERING</span>
          <span className="pg-about-timeline">8-WEEK PROJECT</span>
        </div>

        <h2>PhishGuard AI Platform</h2>
        <p>
          PhishGuard AI analyzes submitted URLs to estimate whether a link
          exhibits Legitimate, Suspicious, or Phishing characteristics. It
          separates lexical machine learning inference, performed strictly on
          URL structure without visiting the target website, from optional,
          SSRF-hardened domain intelligence checks.
        </p>
        <p className="pg-about-disclaimer">
          No automated analyzer can guarantee that a website is safe. PhishGuard
          AI reports interpretable risk indicators, uncertainty states, and
          precautionary guidance.
        </p>
      </section>

      <section className="pg-about-panel">
        <div className="pg-about-section-heading">
          <div>
            <span className="pg-section-kicker">SYSTEM DESIGN</span>
            <h2>Modular System Architecture</h2>
            <p>High-level request and analysis workflow</p>
          </div>
          <span className="pg-about-section-number">01</span>
        </div>

        <pre className="pg-architecture">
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

      <div className="pg-about-grid">
        <section className="pg-about-panel">
          <div className="pg-about-section-heading">
            <div>
              <span className="pg-section-kicker">IMPLEMENTATION</span>
              <h2>Technology Stack</h2>
              <p>Core frameworks, libraries, and infrastructure</p>
            </div>
            <span className="pg-about-section-number">02</span>
          </div>

          <dl className="pg-tech-list">
            {technologies.map(([name, value]) => (
              <div key={name} className="pg-tech-row">
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="pg-about-panel">
          <div className="pg-about-section-heading">
            <div>
              <span className="pg-section-kicker">PROTECTIVE MEASURES</span>
              <h2>Security Controls</h2>
              <p>Key safeguards and implementation practices</p>
            </div>
            <span className="pg-about-section-number">03</span>
          </div>

          <ul className="pg-security-list">
            {securityControls.map((control) => (
              <li key={control}>
                <span className="pg-security-check" aria-hidden="true">✓</span>
                <span>{control}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="pg-about-footer">
        <span className="pg-about-footer-indicator" />
        <span>PHISHGUARD AI</span>
        <span className="pg-about-footer-divider">/</span>
        <span>PROJECT DOCUMENTATION</span>
      </footer>
    </main>
  );
}
