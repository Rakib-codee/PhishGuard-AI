"""Pydantic request/response schemas for scan and model endpoints (Milestone 5)."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


RiskCategory = Literal["Low", "Medium", "High"]
Classification = Literal["legitimate", "suspicious", "phishing"]
DomainIntelStatus = Literal["completed", "unavailable", "blocked", "skipped"]


class ScanRequest(BaseModel):
    """Payload accepted by POST /api/scan."""

    url: str = Field(min_length=1, max_length=2048, description="URL to analyze.")
    include_domain_intel: bool = Field(
        default=False,
        description=(
            "Opt-in SSRF-guarded DNS/TLS/WHOIS metadata lookup. The URL itself "
            "is never visited, rendered, or executed."
        ),
    )


MAX_BULK_URLS = 50


class BulkScanRequest(BaseModel):
    """Payload accepted by POST /api/scan/bulk (max 50 URLs)."""

    urls: list[str] = Field(
        min_length=1,
        max_length=MAX_BULK_URLS,
        description="URLs to analyze, one scan record is saved per URL.",
    )
    include_domain_intel: bool = Field(
        default=False,
        description="Opt-in SSRF-guarded domain intelligence per URL.",
    )


class BulkScanItemResult(BaseModel):
    """One row of a bulk scan: either a saved scan or an error."""

    url: str
    success: bool
    scan: "ScanResponse | None" = None
    error: str | None = None


class BulkScanResponse(BaseModel):
    """Bulk scan summary; one bad URL never fails the whole batch."""

    total: int
    succeeded: int
    failed: int
    results: list[BulkScanItemResult]


class FeatureContribution(BaseModel):
    """One feature's observed value and contribution to the prediction."""

    feature: str
    value: float
    importance: float = Field(description="Global model importance share (0-1).")
    direction: Literal["raises_risk", "lowers_risk", "neutral"]
    explanation: str


class DomainIntelResult(BaseModel):
    """SSRF-guarded domain intelligence summary."""

    status: DomainIntelStatus
    hostname: str | None = None
    resolved_addresses: list[str] = Field(default_factory=list)
    dns_mx_records: int | None = None
    tls_available: bool | None = None
    tls_issuer: str | None = None
    tls_days_until_expiry: int | None = None
    tls_self_signed: bool | None = None
    domain_age_days: int | None = None
    findings: list[str] = Field(default_factory=list)
    error: str | None = None


class ModelPrediction(BaseModel):
    """Per-model probability output."""

    model: str
    phishing_probability: float


class ScanResponse(BaseModel):
    """Full analysis result returned by POST /api/scan and GET /api/scans/{id}."""

    id: int
    url: str
    domain: str
    classification: Classification
    risk_score: float = Field(description="Combined risk score, 0-100.")
    risk_category: RiskCategory
    phishing_probability: float
    random_forest_probability: float
    xgboost_probability: float
    best_model: str
    features: dict[str, float]
    explanation: list[FeatureContribution]
    guidance: list[str]
    domain_intel: DomainIntelResult | None
    created_at: datetime


class ScanListItem(BaseModel):
    """Compact scan row used by the history list and CSV export."""

    id: int
    url: str
    domain: str
    classification: Classification
    risk_score: float
    risk_category: RiskCategory
    created_at: datetime


class ScanListResponse(BaseModel):
    """Paginated scan history response."""

    total: int
    page: int
    page_size: int
    items: list[ScanListItem]


class DailyScanCount(BaseModel):
    date: str
    total: int
    phishing: int
    suspicious: int
    legitimate: int


class AnalyticsResponse(BaseModel):
    """Aggregated scan analytics for dashboard charts."""

    total_scans: int
    classification_counts: dict[str, int]
    risk_category_counts: dict[str, int]
    average_risk_score: float
    daily_activity: list[DailyScanCount]
    risk_distribution: list[dict[str, int | str]]


class DashboardStatsResponse(BaseModel):
    """Headline metrics for the frontend dashboard."""

    total_scans: int
    phishing_detected: int
    suspicious_detected: int
    legitimate_detected: int
    average_risk_score: float
    high_risk_share: float
    recent_scans: list[ScanListItem]


class ModelInfoResponse(BaseModel):
    """Active model artifacts, dataset provenance, and feature schema."""

    ml_engine_status: str
    best_model: str | None
    models: dict[str, dict[str, object]]
    feature_count: int
    feature_names: list[str]
    trained_at: str | None
    dataset: dict[str, object] | None


class ModelMetricsResponse(BaseModel):
    """Held-out evaluation metrics reported from the saved evaluation report."""

    available: bool
    generated_at: str | None = None
    dataset: dict[str, object] | None = None
    evaluations: dict[str, dict[str, object]] = Field(default_factory=dict)
    top_feature_importances: dict[str, list[dict[str, object]]] = Field(
        default_factory=dict
    )
    best_model_by_roc_auc: str | None = None
