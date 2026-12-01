"""SQLAlchemy ORM model for persisted URL scan records (Milestone 5)."""

from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class ScanRecord(Base):
    """A single URL scan persisted for history, analytics, and CSV export.

    Feature vectors and explanation payloads are stored as JSON text so the
    scan detail endpoint can replay the exact analysis without re-running
    inference.
    """

    __tablename__ = "scan_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    url: Mapped[str] = mapped_column(String(2048), index=True)
    domain: Mapped[str] = mapped_column(String(253), index=True)
    classification: Mapped[str] = mapped_column(String(16), index=True)
    risk_score: Mapped[float] = mapped_column(Float)
    risk_category: Mapped[str] = mapped_column(String(8))
    phishing_probability: Mapped[float] = mapped_column(Float)
    random_forest_probability: Mapped[float] = mapped_column(Float)
    xgboost_probability: Mapped[float] = mapped_column(Float)
    best_model: Mapped[str] = mapped_column(String(32))
    domain_intel_status: Mapped[str] = mapped_column(String(16), default="skipped")
    domain_intel_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    features_json: Mapped[str] = mapped_column(Text)
    explanation_json: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )
