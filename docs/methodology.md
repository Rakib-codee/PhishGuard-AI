# PhishGuard AI — Methodology Report (Milestone 8)

## 1. Problem Statement

Phishing URLs imitate trusted brands to harvest credentials. The goal of this
project is to estimate the risk of a submitted URL **without ever visiting,
rendering, or executing it**, using only lexical and structural properties of
the URL string, and to present the result with interpretable explanations.

## 2. Dataset Construction (Milestone 2)

| Property | Value |
| :--- | :--- |
| Phishing source | Phishing.Database — `phishing-links-ACTIVE.txt` (community-verified live phishing URLs) |
| Legitimate source | Tranco top-1M domain ranking (research-grade, resistant to manipulation) |
| Class balance | ~12,000 per class (capped), 23,992 total after cleaning |
| Cleaning | NFC Unicode normalization, control-character stripping, scheme/host validation via the same sanitizer used at scan time, exact-duplicate removal |
| Legitimate diversity | Tranco domains deterministically expanded with common benign paths (`/about`, `/products`, ...) and query strings, plus an HTTP slice, so the class is not trivially separable |

### Domain-grouped split

Naive random splitting leaks information: dozens of URLs from one phishing kit
share a domain, so a random split places near-duplicates in both train and
test. PhishGuard AI instead assigns **every URL of a registered domain to a
single split** (80% train / 20% test, seeded at 42), and the pipeline asserts
the domain intersection is empty. Test metrics therefore measure
generalization to *unseen domains*, not memorization.

## 3. Feature Engineering (Milestone 3)

26 lexical/structural features computed purely from the URL string
(`backend/app/ml/features.py`):

- **Length & composition:** URL/hostname/path/query length, digit ratio,
  special-character count, Shannon entropy of the hostname.
- **Structural:** dots, hyphens, underscores, slashes, subdomain count,
  hyphens in subdomains, TLD length, query parameter count.
- **Binary risk flags:** IP host (incl. hex-obfuscated), `@` symbol, `//`
  redirect inside the path, non-default port, percent-encoded bytes, punycode
  (`xn--`), HTTPS usage, URL shortener host.
- **Semantic:** phishing keyword hits (login, verify, secure, ...),
  brand-impersonation mismatch (known brand appearing outside the registered
  domain, e.g. `paypal.com.evil-host.tk`).

The same module serves training and inference, and the ordered schema is
persisted with the model artifacts — there is exactly one feature definition
in the codebase.

## 4. Models & Training (Milestone 4)

- **Random Forest:** 200 trees, `class_weight="balanced_subsample"`, `min_samples_split=4`.
- **XGBoost:** 300 rounds, depth 8, learning rate 0.1, subsample/colsample 0.9.
- Both trained on the identical feature matrix; inference averages the two
  phishing probabilities (ensemble) and reports each model separately.

## 5. Evaluation Results (held-out test set, 4,885 URLs)

| Metric | Random Forest | XGBoost |
| :--- | ---: | ---: |
| Accuracy | 99.06% | 98.67% |
| Precision | 99.38% | 99.30% |
| Recall | 98.73% | 98.04% |
| F1 score | 99.06% | 98.66% |
| ROC-AUC | 0.9998 | 0.9996 |
| False-positive rate | 0.62% | 0.70% |
| Confusion matrix (TN/FP/FN/TP) | 2422 / 15 / 31 / 2417 | 2420 / 17 / 48 / 2400 |

Top global feature importances (Random Forest): `num_digits`, `uses_https`,
`num_dots`, `num_subdomains`, `digit_ratio`, `url_length`.

### Limitations (stated honestly)

- The corpus reflects its sources: active phishing feeds and top-domain
  rankings. Real-world adversarial URLs crafted to look lexically clean are
  underrepresented, so production false-negative rates will be higher.
- Metrics are reported only on the domain-grouped held-out split; no claim of
  perfection is made. The UI always pairs scores with precautionary guidance
  and never declares a site "safe".

## 6. Risk Scoring & Explainability (Milestones 5–6)

`risk_score = ensemble_probability × 100`, bounded adjustments (up to +15) from
opt-in domain intelligence (newly registered domain, missing/self-signed TLS,
absent MX records). Categories: **Low 0–29**, **Medium 30–69**, **High 70–100**
(mapping to legitimate / suspicious / phishing). Explanations rank observed
features by trained model importance and describe each in plain language, with
direction (raises/lowers risk).

## 7. Security Posture

- URLs are never fetched; domain intelligence reads DNS/TLS/WHOIS metadata only.
- SSRF guard rejects private, loopback, link-local, multicast, and reserved
  address ranges, including DNS answers that mix public and private IPs.
- Input hardening: scheme allowlist (http/https), credential-bearing URLs
  (`user:pass@host`) rejected, obfuscated hex hosts rejected, 2048-char cap,
  NFC normalization, parameterized SQL only (SQLAlchemy), restrictive CORS.
