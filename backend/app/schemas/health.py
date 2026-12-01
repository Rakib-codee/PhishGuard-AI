"""Pydantic response schema for the API health check endpoint."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Structured payload returned by GET /api/health."""

    status: Literal["healthy", "degraded"] = Field(
        description="Overall backend readiness state."
    )
    service: str = Field(description="Service identifier.")
    version: str = Field(description="Current API version.")
    milestone: int = Field(description="Active implementation milestone.")
    environment: str = Field(description="Configured runtime environment.")
    database_status: str = Field(description="Database connectivity status.")
    ml_engine_status: str = Field(
        description="Machine learning pipeline implementation status."
    )
    timestamp: datetime = Field(description="UTC timestamp of the health response.")
