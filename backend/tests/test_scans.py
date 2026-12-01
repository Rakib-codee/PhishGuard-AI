"""End-to-end scan API, persistence, analytics, and export tests (Milestones 5 & 7)."""

import csv
import io

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

PHISHING_URL = (
    "http://paypal-verify.account-secure.evil-host.tk/login/confirm?id=123"
)
LEGITIMATE_URL = "https://www.wikipedia.org/wiki/Phishing"


@pytest.fixture(scope="module")
def phishing_scan_id() -> int:
    response = client.post("/api/scan", json={"url": PHISHING_URL})
    assert response.status_code == 201
    return int(response.json()["id"])


def test_scan_phishing_url_scores_high(phishing_scan_id: int) -> None:
    response = client.get(f"/api/scans/{phishing_scan_id}")
    assert response.status_code == 200
    payload = response.json()
    assert payload["classification"] == "phishing"
    assert payload["risk_category"] == "High"
    assert payload["risk_score"] >= 70
    assert payload["risk_score"] <= 100
    assert len(payload["features"]) == 26
    assert len(payload["explanation"]) > 0
    assert payload["guidance"]
    assert payload["domain"] == "evil-host.tk"


def test_scan_legitimate_url_scores_low() -> None:
    response = client.post("/api/scan", json={"url": LEGITIMATE_URL})
    assert response.status_code == 201
    payload = response.json()
    assert payload["classification"] == "legitimate"
    assert payload["risk_category"] == "Low"
    assert payload["risk_score"] < 30


def test_scan_normalizes_url_before_persisting() -> None:
    response = client.post("/api/scan", json={"url": "  Example.COM/About "})
    assert response.status_code == 201
    assert response.json()["url"] == "https://example.com/About"


def test_scan_rejects_invalid_urls() -> None:
    for bad in ("ftp://evil.com/x", "not a url at all ::", ""):
        response = client.post("/api/scan", json={"url": bad})
        assert response.status_code == 422, bad


def test_scan_with_domain_intel_blocks_private_ip() -> None:
    response = client.post(
        "/api/scan",
        json={"url": "http://127.0.0.1:8080/login", "include_domain_intel": True},
    )
    assert response.status_code == 201
    intel = response.json()["domain_intel"]
    assert intel is not None
    assert intel["status"] == "blocked"
    assert "SSRF" in intel["findings"][0]


def test_scan_history_lists_and_filters() -> None:
    response = client.get("/api/scans", params={"classification": "phishing"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] >= 1
    assert all(item["classification"] == "phishing" for item in payload["items"])

    search = client.get("/api/scans", params={"search": "evil-host"})
    assert search.status_code == 200
    assert search.json()["total"] >= 1

    empty = client.get("/api/scans", params={"search": "no-such-domain-zzz"})
    assert empty.json()["total"] == 0


def test_scan_history_pagination() -> None:
    first = client.get("/api/scans", params={"page": 1, "page_size": 1})
    assert first.status_code == 200
    payload = first.json()
    assert payload["page"] == 1
    assert payload["page_size"] == 1
    assert len(payload["items"]) == 1


def test_get_missing_scan_returns_404() -> None:
    response = client.get("/api/scans/999999")
    assert response.status_code == 404


def test_delete_scan_removes_record() -> None:
    created = client.post("/api/scan", json={"url": "https://example.org/"})
    scan_id = created.json()["id"]

    deleted = client.delete(f"/api/scans/{scan_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/scans/{scan_id}").status_code == 404


def test_delete_missing_scan_returns_404() -> None:
    assert client.delete("/api/scans/999999").status_code == 404


def test_csv_export_contains_scan_rows() -> None:
    response = client.get("/api/export/csv")
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]

    rows = list(csv.DictReader(io.StringIO(response.text)))
    assert rows, "CSV export must contain at least one scan row"
    header = set(rows[0].keys())
    assert {"id", "url", "classification", "risk_score", "created_at"} <= header


def test_analytics_aggregations_are_consistent() -> None:
    analytics = client.get("/api/analytics").json()
    total = analytics["total_scans"]
    counts = analytics["classification_counts"]
    assert total == sum(counts.values())
    assert len(analytics["risk_distribution"]) == 10
    assert analytics["daily_activity"]

    stats = client.get("/api/dashboard/stats").json()
    assert stats["total_scans"] == total
    assert stats["recent_scans"]


def test_model_info_and_metrics_endpoints() -> None:
    info = client.get("/api/model/info").json()
    assert info["ml_engine_status"] == "ready"
    assert info["feature_count"] == 26
    assert set(info["models"]) == {"random_forest", "xgboost"}

    metrics = client.get("/api/model/metrics").json()
    assert metrics["available"] is True
    rf = metrics["evaluations"]["random_forest"]
    xgb = metrics["evaluations"]["xgboost"]
    for evaluation in (rf, xgb):
        assert evaluation["accuracy"] > 0.90
        assert 0.0 <= evaluation["false_positive_rate"] < 0.05
        assert evaluation["roc_auc"] > 0.95
