"""REST endpoints for URL scanning, history, analytics, and export (Milestone 5)."""

from __future__ import annotations

import csv
import io
import json
import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.ml.inference import ml_engine
from app.models.scan import ScanRecord
from app.schemas.scan import (
    AnalyticsResponse,
    BulkScanItemResult,
    BulkScanRequest,
    BulkScanResponse,
    DailyScanCount,
    DashboardStatsResponse,
    ScanListItem,
    ScanListResponse,
    ScanRequest,
    ScanResponse,
)
from app.security.url_sanitizer import URLValidationError
from app.services.scan_service import perform_scan, record_to_response

logger = logging.getLogger("phishguard.api.scans")

router = APIRouter(tags=["URL Scanning"])


@router.post(
    "/scan",
    response_model=ScanResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Analyze a URL for phishing risk",
)
def create_scan(payload: ScanRequest, db: Session = Depends(get_db)) -> ScanResponse:
    """Validate a URL, run lexical ML inference, optionally add SSRF-guarded
    domain intelligence, persist the record, and return the full analysis."""
    if not ml_engine.is_ready():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "ML models are not trained yet. Run "
                "ml/training/train_model.py to produce the model artifacts."
            ),
        )
    try:
        record = perform_scan(db, payload.url, payload.include_domain_intel)
    except URLValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    logger.info("Scan %s completed for domain %s", record.id, record.domain)
    return record_to_response(record)


@router.post(
    "/scan/bulk",
    response_model=BulkScanResponse,
    summary="Analyze up to 50 URLs in one batch",
)
def create_bulk_scan(
    payload: BulkScanRequest, db: Session = Depends(get_db)
) -> BulkScanResponse:
    """Scan many URLs, saving one record each.

    Invalid URLs are reported per-row instead of failing the batch,
    so a pasted list with one typo still returns the other results.
    """
    if not ml_engine.is_ready():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "ML models are not trained yet. Run "
                "ml/training/train_model.py to produce the model artifacts."
            ),
        )
    results: list[BulkScanItemResult] = []
    for raw_url in payload.urls:
        candidate = raw_url.strip()
        if not candidate:
            results.append(
                BulkScanItemResult(
                    url=raw_url, success=False, error="URL cannot be empty."
                )
            )
            continue
        try:
            record = perform_scan(
                db, candidate, payload.include_domain_intel
            )
        except URLValidationError as exc:
            db.rollback()
            results.append(
                BulkScanItemResult(
                    url=candidate, success=False, error=str(exc)
                )
            )
        else:
            results.append(
                BulkScanItemResult(
                    url=candidate,
                    success=True,
                    scan=record_to_response(record),
                )
            )
    succeeded = sum(1 for item in results if item.success)
    logger.info(
        "Bulk scan completed: %d/%d succeeded", succeeded, len(results)
    )
    return BulkScanResponse(
        total=len(results),
        succeeded=succeeded,
        failed=len(results) - succeeded,
        results=results,
    )


@router.get(
    "/scans",
    response_model=ScanListResponse,
    summary="List scan history with search, filter, sort, and pagination",
)
def list_scans(
    db: Session = Depends(get_db),
    search: str | None = Query(default=None, max_length=255),
    classification: str | None = Query(
        default=None, pattern="^(legitimate|suspicious|phishing)$"
    ),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort: str = Query(default="desc", pattern="^(asc|desc)$"),
) -> ScanListResponse:
    """Return a paginated page of persisted scans."""
    query = select(ScanRecord)
    count_query = select(func.count(ScanRecord.id))

    if search:
        pattern = f"%{search.strip()}%"
        condition = or_(
            ScanRecord.url.ilike(pattern),
            ScanRecord.domain.ilike(pattern),
        )
        query = query.where(condition)
        count_query = count_query.where(condition)
    if classification:
        query = query.where(ScanRecord.classification == classification)
        count_query = count_query.where(ScanRecord.classification == classification)

    order_column = ScanRecord.created_at
    query = query.order_by(
        order_column.asc() if sort == "asc" else order_column.desc()
    )

    total = db.execute(count_query).scalar_one()
    records = (
        db.execute(query.offset((page - 1) * page_size).limit(page_size))
        .scalars()
        .all()
    )

    return ScanListResponse(
        total=int(total),
        page=page,
        page_size=page_size,
        items=[
            ScanListItem(
                id=record.id,
                url=record.url,
                domain=record.domain,
                classification=record.classification,  # type: ignore[arg-type]
                risk_score=record.risk_score,
                risk_category=record.risk_category,  # type: ignore[arg-type]
                created_at=record.created_at,
            )
            for record in records
        ],
    )


@router.get(
    "/scans/{scan_id}",
    response_model=ScanResponse,
    summary="Retrieve a full scan detail with features and explanation",
)
def get_scan(scan_id: int, db: Session = Depends(get_db)) -> ScanResponse:
    record = db.get(ScanRecord, scan_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found."
        )
    return record_to_response(record)


@router.delete(
    "/scans/{scan_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    summary="Delete a scan record",
)
def delete_scan(scan_id: int, db: Session = Depends(get_db)):
    record = db.get(ScanRecord, scan_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found."
        )
    db.delete(record)
    db.commit()


@router.get(
    "/export/csv",
    summary="Export the complete scan history as CSV",
)
def export_scans_csv(
    db: Session = Depends(get_db),
    search: str | None = Query(default=None, max_length=255),
    classification: str | None = Query(
        default=None, pattern="^(legitimate|suspicious|phishing)$"
    ),
) -> StreamingResponse:
    """Stream scan history as CSV, honouring the history filters."""
    query = select(ScanRecord).order_by(ScanRecord.created_at.desc())
    if search:
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                ScanRecord.url.ilike(pattern),
                ScanRecord.domain.ilike(pattern),
            )
        )
    if classification:
        query = query.where(ScanRecord.classification == classification)
    records = db.execute(query).scalars().all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "id",
            "url",
            "domain",
            "classification",
            "risk_score",
            "risk_category",
            "phishing_probability",
            "random_forest_probability",
            "xgboost_probability",
            "domain_intel_status",
            "created_at",
        ]
    )
    for record in records:
        writer.writerow(
            [
                record.id,
                record.url,
                record.domain,
                record.classification,
                record.risk_score,
                record.risk_category,
                record.phishing_probability,
                record.random_forest_probability,
                record.xgboost_probability,
                record.domain_intel_status,
                record.created_at.isoformat(),
            ]
        )

    buffer.seek(0)
    filename = f"phishguard_scans_{datetime.now(timezone.utc):%Y%m%d_%H%M%S}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _daily_activity(db: Session, days: int = 14) -> list[DailyScanCount]:
    """Aggregate per-day scan counts for the trailing window."""
    since = datetime.now(timezone.utc) - timedelta(days=days)
    records = (
        db.execute(
            select(ScanRecord.created_at, ScanRecord.classification).where(
                ScanRecord.created_at >= since
            )
        ).all()
    )

    buckets: dict[str, dict[str, int]] = {}
    for created_at, classification in records:
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        day = created_at.date().isoformat()
        bucket = buckets.setdefault(
            day, {"total": 0, "phishing": 0, "suspicious": 0, "legitimate": 0}
        )
        bucket["total"] += 1
        if classification in ("phishing", "suspicious", "legitimate"):
            bucket[classification] += 1

    return [
        DailyScanCount(
            date=day,
            total=counts["total"],
            phishing=counts["phishing"],
            suspicious=counts["suspicious"],
            legitimate=counts["legitimate"],
        )
        for day, counts in sorted(buckets.items())
    ]


@router.get(
    "/analytics",
    response_model=AnalyticsResponse,
    summary="Aggregated scan analytics for charts",
)
def get_analytics(db: Session = Depends(get_db)) -> AnalyticsResponse:
    """Compute classification, risk-category, and trend aggregations."""
    total = int(db.execute(select(func.count(ScanRecord.id))).scalar_one())

    classification_counts: dict[str, int] = {
        "legitimate": 0,
        "suspicious": 0,
        "phishing": 0,
    }
    risk_category_counts: dict[str, int] = {"Low": 0, "Medium": 0, "High": 0}
    for classification, count in db.execute(
        select(ScanRecord.classification, func.count()).group_by(
            ScanRecord.classification
        )
    ).all():
        classification_counts[str(classification)] = int(count)
    for category, count in db.execute(
        select(ScanRecord.risk_category, func.count()).group_by(
            ScanRecord.risk_category
        )
    ).all():
        risk_category_counts[str(category)] = int(count)

    average_risk = db.execute(
        select(func.avg(ScanRecord.risk_score))
    ).scalar_one()
    average_risk_score = round(float(average_risk), 1) if average_risk else 0.0

    # Risk-score distribution in 10-point bands for histogram rendering.
    distribution: list[dict[str, int | str]] = [
        {"band": f"{low}-{low + 9}", "count": 0} for low in range(0, 100, 10)
    ]
    for (score,) in db.execute(select(ScanRecord.risk_score)).all():
        band_index = min(int(float(score) // 10), 9)
        distribution[band_index]["count"] = int(
            distribution[band_index]["count"]
        ) + 1

    return AnalyticsResponse(
        total_scans=total,
        classification_counts=classification_counts,
        risk_category_counts=risk_category_counts,
        average_risk_score=average_risk_score,
        daily_activity=_daily_activity(db),
        risk_distribution=distribution,
    )


@router.get(
    "/dashboard/stats",
    response_model=DashboardStatsResponse,
    summary="Headline metrics and recent scans for the dashboard",
)
def get_dashboard_stats(db: Session = Depends(get_db)) -> DashboardStatsResponse:
    total = int(db.execute(select(func.count(ScanRecord.id))).scalar_one())

    def count_by_classification(value: str) -> int:
        return int(
            db.execute(
                select(func.count(ScanRecord.id)).where(
                    ScanRecord.classification == value
                )
            ).scalar_one()
        )

    high_risk = int(
        db.execute(
            select(func.count(ScanRecord.id)).where(
                ScanRecord.risk_category == "High"
            )
        ).scalar_one()
    )
    average_risk = db.execute(
        select(func.avg(ScanRecord.risk_score))
    ).scalar_one()

    recent = (
        db.execute(
            select(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(5)
        )
        .scalars()
        .all()
    )

    return DashboardStatsResponse(
        total_scans=total,
        phishing_detected=count_by_classification("phishing"),
        suspicious_detected=count_by_classification("suspicious"),
        legitimate_detected=count_by_classification("legitimate"),
        average_risk_score=(
            round(float(average_risk), 1) if average_risk else 0.0
        ),
        high_risk_share=round(100.0 * high_risk / total, 1) if total else 0.0,
        recent_scans=[
            ScanListItem(
                id=record.id,
                url=record.url,
                domain=record.domain,
                classification=record.classification,  # type: ignore[arg-type]
                risk_score=record.risk_score,
                risk_category=record.risk_category,  # type: ignore[arg-type]
                created_at=record.created_at,
            )
            for record in recent
        ],
    )
