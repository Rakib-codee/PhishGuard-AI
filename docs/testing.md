# PhishGuard AI — Testing & Verification Report (Milestone 7)

## Backend — Pytest (58 tests, all passing)

Run: `cd backend && source .venv/bin/activate && pytest -v`

Tests execute against an isolated temporary SQLite database
(`tests/conftest.py`) — the development database is never touched.

| Suite | Coverage |
| :--- | :--- |
| `tests/test_health.py` | `/api/health` payload, root endpoint, restrictive CORS preflight |
| `tests/test_features.py` | Feature/schema parity, phishing flag detection (IP host, @ symbol, `//` redirect, hex encoding, punycode, shorteners, brand mismatch), entropy ordering, multi-label TLD registered-domain extraction |
| `tests/test_security.py` | URL sanitizer (scheme allowlist, credential rejection, port/IP validation, length caps, normalization) and SSRF guards (loopback, RFC-1918, link-local `169.254.169.254`, multicast, unspecified addresses blocked; public IPs allowed) |
| `tests/test_scans.py` | End-to-end scan lifecycle: phishing scores High, legitimate scores Low, URL normalization, invalid-input 422s, SSRF-blocked domain intel, history search/filter/pagination, detail, delete (204/404), CSV export contents, analytics aggregation consistency, model info/metrics thresholds |

## Frontend — Node test runner (12 tests, all passing)

Run: `npx tsx --test src/utils/*.test.ts`

- `src/utils/healthStatus.test.ts` — API base-URL resolution, health response
  normalization, honest offline/degraded error mapping, roadmap integrity.
- `src/utils/risk.test.ts` — 30/70 risk threshold colors, classification
  labels/badges, probability formatting, feature-name formatting, URL
  truncation, timestamp handling.

## Static gates

- `npm run lint` — TypeScript strict check (`tsc --noEmit`): clean.
- `npm run build` — production Vite build: succeeds.

## Security verification highlights

- Private/loopback/link-local scan targets (e.g. `http://127.0.0.1:8080/login`,
  `http://169.254.169.254/latest/meta-data`) complete the lexical scan but
  have domain intelligence **blocked** by the SSRF guard — verified in tests.
- Credential-bearing URLs (`user:pass@host`), non-HTTP(S) schemes, malformed
  IPv4, and oversized inputs are rejected with 422 — verified in tests.
