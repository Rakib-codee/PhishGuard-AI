"""Bulk scan request-schema tests (endpoint needs trained models)."""

import pytest
from pydantic import ValidationError

from app.schemas.scan import MAX_BULK_URLS, BulkScanRequest


def test_bulk_request_accepts_up_to_limit() -> None:
    payload = BulkScanRequest(urls=["https://example.com"] * MAX_BULK_URLS)
    assert len(payload.urls) == MAX_BULK_URLS
    assert payload.include_domain_intel is False


def test_bulk_request_rejects_empty_list() -> None:
    with pytest.raises(ValidationError):
        BulkScanRequest(urls=[])


def test_bulk_request_rejects_over_limit() -> None:
    with pytest.raises(ValidationError):
        BulkScanRequest(urls=["https://example.com"] * (MAX_BULK_URLS + 1))
