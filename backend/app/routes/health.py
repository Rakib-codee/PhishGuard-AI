"""Health check endpoint verifying API and database readiness."""

from datetime import datetime, timezone
from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from app.config import get_settings
from app.database import check_database_connection
from app.ml.inference import ml_engine
from app.schemas.health import HealthResponse


router = APIRouter(tags=["System Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check API and database health",
)
def get_health() -> JSONResponse | HealthResponse:
    """Return service metadata, database readiness, and current milestone status."""
    settings = get_settings()
    db_ok, db_status = check_database_connection()

    payload = HealthResponse(
        status="healthy" if db_ok else "degraded",
        service=settings.app_name,
        version=settings.app_version,
        milestone=8,
        environment=settings.environment,
        database_status=db_status,
        ml_engine_status=ml_engine.status,
        timestamp=datetime.now(timezone.utc),
    )

    if not db_ok:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(mode="json"),
        )

    return payload
