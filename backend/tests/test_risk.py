"""Risk-combination tests: domain-intel adjustments must actually fire."""

from app.services.risk import classify_risk, combine_risk


def _intel(**overrides):
    base = {
        "status": "completed",
        "domain_age_days": 1000,
        "tls_available": True,
        "tls_self_signed": False,
        "tls_days_until_expiry": 90,
        "dns_mx_records": 2,
    }
    base.update(overrides)
    return base


def test_no_adjustment_for_healthy_domain() -> None:
    score, adjustments = combine_risk(0.10, _intel())
    assert score == 10.0
    assert adjustments == []


def test_new_domain_adjustment() -> None:
    score, adjustments = combine_risk(0.10, _intel(domain_age_days=5))
    assert score == 20.0
    assert any("newly registered" in item for item in adjustments)


def test_missing_tls_adjustment_fires() -> None:
    score, adjustments = combine_risk(0.10, _intel(tls_available=False))
    assert score == 15.0
    assert any("no TLS" in item for item in adjustments)


def test_expired_tls_adjustment_fires() -> None:
    score, adjustments = combine_risk(
        0.10, _intel(tls_days_until_expiry=-3)
    )
    assert score == 15.0
    assert any("expired" in item for item in adjustments)


def test_no_mx_adjustment_fires() -> None:
    score, adjustments = combine_risk(0.10, _intel(dns_mx_records=0))
    assert score == 12.0
    assert any("MX" in item for item in adjustments)


def test_unknown_intel_values_do_not_adjust() -> None:
    score, adjustments = combine_risk(
        0.10,
        _intel(
            domain_age_days=None,
            tls_available=None,
            tls_days_until_expiry=None,
            dns_mx_records=None,
        ),
    )
    assert score == 10.0
    assert adjustments == []


def test_adjustments_are_capped_at_15() -> None:
    score, _ = combine_risk(
        0.10,
        _intel(
            domain_age_days=1,
            tls_available=False,
            dns_mx_records=0,
        ),
    )
    assert score == 25.0  # 10 base + capped 15, not +17


def test_classify_risk_thresholds() -> None:
    assert classify_risk(29.9) == ("legitimate", "Low")
    assert classify_risk(30.0) == ("suspicious", "Medium")
    assert classify_risk(70.0) == ("phishing", "High")
