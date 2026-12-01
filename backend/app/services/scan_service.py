"""Scan orchestration: validation, ML inference, domain intel, persistence (Milestone 5)."""

from __future__ import annotations

import json
from typing import Any

from sqlalchemy.orm import Session

from app.ml.features import registered_domain
from app.ml.inference import ml_engine
from app.models.scan import ScanRecord
from app.schemas.scan import ScanResponse
from app.security.url_sanitizer import normalize_url
from app.services import domain_intel as domain_intel_service
from app.services.risk import classify_risk, combine_risk


def perform_scan(
    db: Session, raw_url: str, include_domain_intel: bool
) -> ScanRecord:
    """Execute a full scan pipeline and persist the resulting record.

    The URL is normalized/validated first; ML inference is purely lexical;
    domain intelligence is opt-in and SSRF-guarded. The final record stores
    the full feature vector and explanation so history views can replay the
    exact analysis.
    """
    normalized_url = normalize_url(raw_url)

    prediction = ml_engine.predict(normalized_url)

    intel: dict[str, Any] | None = None
    intel_status = "skipped"
    if include_domain_intel:
        intel = domain_intel_service.analyze_domain(normalized_url)
        intel_status = str(intel.get("status", "unavailable"))

    risk_score, adjustments = combine_risk(
        prediction.phishing_probability, intel
    )
    classification, risk_category = classify_risk(risk_score)

    guidance = list(prediction.guidance)
    if adjustments:
        guidance.append(
            "Domain-intelligence adjustments applied: " + "; ".join(adjustments)
        )

    record = ScanRecord(
        url=normalized_url,
        domain=registered_domain(normalized_url),
        classification=classification,
        risk_score=risk_score,
        risk_category=risk_category,
        phishing_probability=prediction.phishing_probability,
        random_forest_probability=prediction.probabilities.get(
            "random_forest", prediction.phishing_probability
        ),
        xgboost_probability=prediction.probabilities.get(
            "xgboost", prediction.phishing_probability
        ),
        best_model=prediction.best_model,
        domain_intel_status=intel_status,
        domain_intel_json=json.dumps(intel) if intel else None,
        features_json=json.dumps(prediction.features),
        explanation_json=json.dumps(
            {
                "explanation": prediction.explanation,
                "guidance": guidance,
                "adjustments": adjustments,
            }
        ),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def record_to_response(record: ScanRecord) -> ScanResponse:
    """Rehydrate a persisted scan record into the API response schema."""
    explanation_payload = json.loads(record.explanation_json or "{}")
    intel = (
        json.loads(record.domain_intel_json)
        if record.domain_intel_json
        else None
    )
    return ScanResponse(
        id=record.id,
        url=record.url,
        domain=record.domain,
        classification=record.classification,  # type: ignore[arg-type]
        risk_score=record.risk_score,
        risk_category=record.risk_category,  # type: ignore[arg-type]
        phishing_probability=record.phishing_probability,
        random_forest_probability=record.random_forest_probability,
        xgboost_probability=record.xgboost_probability,
        best_model=record.best_model,
        features=json.loads(record.features_json),
        explanation=explanation_payload.get("explanation", []),
        guidance=explanation_payload.get("guidance", []),
        domain_intel=intel,
        created_at=record.created_at,
    )
