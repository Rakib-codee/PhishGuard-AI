"""Risk scoring: combines ML probabilities with domain-intelligence signals (Milestone 5)."""

from __future__ import annotations

from typing import Any

# Domain-intelligence adjustments are bounded so the ML model remains the
# primary signal; intel only nudges the final score.
MAX_INTEL_ADJUSTMENT = 15.0


def combine_risk(
    ml_probability: float, domain_intel: dict[str, Any] | None
) -> tuple[float, list[str]]:
    """Combine the ML phishing probability with domain-intel signals.

    Returns (adjusted_risk_score_0_to_100, list_of_applied_adjustments).
    The adjustment list makes every nudge transparent for the explanation UI.
    """
    base_score = ml_probability * 100.0
    adjustments: list[str] = []
    delta = 0.0

    if domain_intel and domain_intel.get("status") == "completed":
        age = domain_intel.get("domain_age_days")
        if isinstance(age, int) and age < 30:
            delta += 10.0
            adjustments.append(
                f"+10: newly registered domain ({age} day(s) old)"
            )

        if domain_intel.get("tls_available") is False:
            delta += 5.0
            adjustments.append("+5: no TLS certificate on port 443")
        elif domain_intel.get("tls_self_signed"):
            delta += 5.0
            adjustments.append("+5: self-signed TLS certificate")

        expiry = domain_intel.get("tls_days_until_expiry")
        if isinstance(expiry, int) and expiry < 0:
            delta += 5.0
            adjustments.append("+5: expired TLS certificate")

        if domain_intel.get("dns_mx_records") == 0:
            delta += 2.0
            adjustments.append("+2: domain publishes no MX records")

    delta = max(-MAX_INTEL_ADJUSTMENT, min(MAX_INTEL_ADJUSTMENT, delta))
    adjusted = max(0.0, min(100.0, base_score + delta))
    return round(adjusted, 1), adjustments


def classify_risk(risk_score: float) -> tuple[str, str]:
    """Map a 0-100 risk score to (classification, risk_category)."""
    if risk_score >= 70:
        return "phishing", "High"
    if risk_score >= 30:
        return "suspicious", "Medium"
    return "legitimate", "Low"
