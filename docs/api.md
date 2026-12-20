# PhishGuard AI — API Reference

Base URL (local): `http://127.0.0.1:8001/api` · Interactive docs: `http://127.0.0.1:8001/docs`

## System

### `GET /api/health`
Service, database, and ML engine readiness.

```json
{
  "status": "healthy",
  "service": "PhishGuard AI API",
  "version": "1.0.0",
  "milestone": 8,
  "environment": "development",
  "database_status": "connected (sqlite)",
  "ml_engine_status": "ready",
  "timestamp": "2026-12-01T19:32:19Z"
}
```

## Scanning

### `POST /api/scan` → `201 Created`
Analyze and persist a URL.

Request:
```json
{ "url": "http://example.tk/login", "include_domain_intel": false }
```

Response highlights: `id`, normalized `url`, `domain`, `classification`
(`legitimate|suspicious|phishing`), `risk_score` (0–100), `risk_category`
(`Low|Medium|High`), per-model probabilities, the full 26-feature vector,
ranked `explanation`, `guidance`, optional `domain_intel`, `created_at`.

Errors: `422` invalid/unsafe URL (details in `detail`), `503` models not trained.

### `POST /api/scan/bulk`
Analyze up to 50 URLs in one batch. Request:
```json
{ "urls": ["https://example.com", "http://evil.tk/login"], "include_domain_intel": false }
```
Returns `{ total, succeeded, failed, results }` where each result is
`{ url, success, scan, error }`. One invalid URL never fails the batch;
every successful URL is persisted like a single scan. `422` if the list
is empty or longer than 50, `503` if models are not trained.

### `GET /api/scans`
History list. Query params: `search`, `classification`
(`legitimate|suspicious|phishing`), `page` (≥1), `page_size` (1–100),
`sort` (`asc|desc`). Returns `{ total, page, page_size, items }`.

### `GET /api/scans/{scan_id}`
Full detail for one scan (same shape as `POST /api/scan`). `404` if missing.

### `DELETE /api/scans/{scan_id}` → `204 No Content`
Removes a record. `404` if missing.

### `GET /api/export/csv`
Streams the complete history as a CSV attachment.

## Analytics

### `GET /api/analytics`
`total_scans`, `classification_counts`, `risk_category_counts`,
`average_risk_score`, `daily_activity` (14-day per-class trend),
`risk_distribution` (10 bands of 0–100).

### `GET /api/dashboard/stats`
Headline counters, `high_risk_share`, and the 5 most recent scans.

## Model Transparency

### `GET /api/model/info`
ML engine status, model artifacts with hyperparameters, ordered feature
schema, dataset provenance.

### `GET /api/model/metrics`
Held-out evaluation report: accuracy/precision/recall/F1/ROC-AUC/FPR and
confusion matrices per model, plus top feature importances.
`available: false` until models are trained.

## Notes

- All timestamps are UTC ISO-8601.
- No endpoint ever fetches the content of a submitted URL; the opt-in
  `include_domain_intel` flag reads DNS/TLS/WHOIS metadata only, behind SSRF
  guards (private/loopback/link-local/reserved ranges are blocked).
