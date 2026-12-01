"""Model transparency endpoints: info, feature schema, and held-out metrics (Milestone 4/5)."""

from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter

from app.config import get_settings
from app.ml.features import FEATURE_NAMES
from app.ml.inference import ml_engine
from app.schemas.scan import ModelInfoResponse, ModelMetricsResponse

router = APIRouter(tags=["Model Information"])


def _evaluation_report_path() -> Path:
    return Path(get_settings().evaluation_report_path)


def _load_evaluation_report() -> dict[str, object] | None:
    path = _evaluation_report_path()
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return None


@router.get(
    "/model/info",
    response_model=ModelInfoResponse,
    summary="Active model artifacts, dataset provenance, and feature schema",
)
def get_model_info() -> ModelInfoResponse:
    metadata = ml_engine.metadata
    report = _load_evaluation_report()
    return ModelInfoResponse(
        ml_engine_status=ml_engine.status,
        best_model=metadata.get("best_model_by_roc_auc"),  # type: ignore[arg-type]
        models=metadata.get("models", {}),  # type: ignore[arg-type]
        feature_count=len(FEATURE_NAMES),
        feature_names=FEATURE_NAMES,
        trained_at=metadata.get("trained_at"),  # type: ignore[arg-type]
        dataset=(report or {}).get("dataset"),  # type: ignore[arg-type]
    )


@router.get(
    "/model/metrics",
    response_model=ModelMetricsResponse,
    summary="Held-out test metrics from the persisted evaluation report",
)
def get_model_metrics() -> ModelMetricsResponse:
    report = _load_evaluation_report()
    if not report:
        return ModelMetricsResponse(available=False)
    return ModelMetricsResponse(
        available=True,
        generated_at=report.get("generated_at"),  # type: ignore[arg-type]
        dataset=report.get("dataset"),  # type: ignore[arg-type]
        evaluations=report.get("evaluations", {}),  # type: ignore[arg-type]
        top_feature_importances=report.get("top_feature_importances", {}),  # type: ignore[arg-type]
        best_model_by_roc_auc=report.get("best_model_by_roc_auc"),  # type: ignore[arg-type]
    )
