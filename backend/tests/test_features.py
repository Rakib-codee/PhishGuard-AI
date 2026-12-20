"""Feature extraction engine tests (Milestone 3)."""

from app.ml.features import (
    FEATURE_COUNT,
    FEATURE_NAMES,
    extract_features,
    extract_feature_vector,
    feature_schema_document,
    registered_domain,
)


def test_feature_vector_matches_schema_order() -> None:
    features = extract_features("https://example.com/path?x=1")
    vector = extract_feature_vector("https://example.com/path?x=1")
    assert len(features) == FEATURE_COUNT == 26
    assert list(features.keys()) == FEATURE_NAMES
    assert vector == [features[name] for name in FEATURE_NAMES]


def test_obvious_phishing_signals_are_detected() -> None:
    features = extract_features(
        "http://paypal-login.secure-verify.evil-host.tk/account/update"
        "?session=ab12&redirect=http%3A%2F%2Fevil.tk"
    )
    assert features["uses_https"] == 0.0
    assert features["brand_in_hostname_mismatch"] == 1.0
    assert features["suspicious_keyword_count"] >= 3
    assert features["num_subdomains"] >= 2
    assert features["has_hex_encoding"] == 1.0


def test_legitimate_url_has_no_risk_flags() -> None:
    features = extract_features("https://www.wikipedia.org/wiki/Phishing")
    assert features["uses_https"] == 1.0
    assert features["has_ip_host"] == 0.0
    assert features["has_at_symbol"] == 0.0
    assert features["brand_in_hostname_mismatch"] == 0.0
    assert features["is_shortening_service"] == 0.0
    assert features["num_subdomains"] == 1.0


def test_ip_host_and_port_detection() -> None:
    features = extract_features("http://192.168.1.1:8080/login")
    assert features["has_ip_host"] == 1.0
    assert features["has_non_default_port"] == 1.0


def test_at_symbol_and_double_slash_redirect() -> None:
    features = extract_features("http://trusted.com@evil.tk//redirect")
    assert features["has_at_symbol"] == 1.0
    assert features["has_double_slash_redirect"] == 1.0


def test_shortener_and_punycode_flags() -> None:
    assert extract_features("https://bit.ly/3Xyz")["is_shortening_service"] == 1.0
    assert extract_features("https://xn--pple-43d.com/")["has_punycode"] == 1.0


def test_entropy_of_random_hostname_exceeds_common_word() -> None:
    random_host = extract_features("http://xj4kq9zw0pzmn2.example.io/")[
        "hostname_entropy"
    ]
    word_host = extract_features("http://www.example.com/")["hostname_entropy"]
    assert random_host > word_host


def test_registered_domain_handles_multi_label_tlds() -> None:
    assert registered_domain("https://login.secure.example.co.uk/x") == "example.co.uk"
    assert registered_domain("https://sub.domain.example.com/") == "example.com"


def test_brand_inside_registered_domain_is_not_flagged() -> None:
    features = extract_features("https://www.paypal.com/signin")
    assert features["brand_in_hostname_mismatch"] == 0.0


def test_feature_schema_document_is_complete() -> None:
    schema = feature_schema_document()
    assert schema["feature_count"] == FEATURE_COUNT
    assert len(schema["feature_names"]) == FEATURE_COUNT


def test_registered_domain_for_ip_host_is_the_ip() -> None:
    assert registered_domain("http://192.168.1.1:8080/login") == "192.168.1.1"
    assert extract_features("http://192.168.1.1/login")["num_subdomains"] == 0.0


def test_brand_token_in_lookalike_domain_is_flagged() -> None:
    for url in (
        "https://paypal-secure.com/login",
        "https://secure-paypal-login.example.tk/",
        "https://paypal.com.evil-host.tk/login",
    ):
        features = extract_features(url)
        assert features["brand_in_hostname_mismatch"] == 1.0, url


def test_brand_substring_inside_innocent_word_is_not_flagged() -> None:
    # "pineapple" contains "apple" but is not impersonation.
    features = extract_features("https://www.pineapple.com/recipes")
    assert features["brand_in_hostname_mismatch"] == 0.0
    # The brand's own subdomain is legitimate.
    features = extract_features("https://login.paypal.com/")
    assert features["brand_in_hostname_mismatch"] == 0.0
