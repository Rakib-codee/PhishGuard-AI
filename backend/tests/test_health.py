"""API health and baseline configuration tests for Milestone 1."""

from fastapi.testclient import TestClient
from app.main import app


client = TestClient(app)


def test_health_endpoint_returns_healthy_status() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200

    payload = response.json()
    assert payload["status"] == "healthy"
    assert payload["service"] == "PhishGuard AI API"
    assert payload["version"] == "0.1.0"
    assert payload["milestone"] == 1
    assert "connected" in payload["database_status"]
    assert payload["ml_engine_status"] == "pending_milestone_4"
    assert "timestamp" in payload


def test_root_endpoint_exposes_service_links() -> None:
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["health"] == "/api/health"
    assert payload["docs"] == "/docs"


def test_cors_allows_configured_origin() -> None:
    response = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"
