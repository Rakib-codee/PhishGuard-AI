"""URL validation/sanitization and SSRF guard tests (Milestones 3 & 5)."""

import pytest

from app.security.ssrf import (
    SSRFBlockedError,
    guard_url_for_lookup,
    is_public_address,
    resolve_hostname_safely,
)
from app.security.url_sanitizer import URLValidationError, normalize_url


class TestNormalizeUrl:
    def test_adds_https_scheme_when_missing(self) -> None:
        assert normalize_url("example.com/login") == "https://example.com/login"

    def test_lowercases_scheme_and_hostname(self) -> None:
        assert normalize_url("HTTP://WWW.Example.COM/A") == "http://www.example.com/A"

    def test_strips_whitespace_and_control_characters(self) -> None:
        assert normalize_url("  https://exa\tmple.com/a b \n") == "https://example.com/ab"

    def test_removes_default_ports(self) -> None:
        assert normalize_url("http://example.com:80/") == "http://example.com/"
        assert normalize_url("https://example.com:443/") == "https://example.com/"

    def test_keeps_non_default_port(self) -> None:
        assert normalize_url("http://example.com:8080/") == "http://example.com:8080/"

    def test_preserves_query_and_fragment(self) -> None:
        result = normalize_url("https://example.com/a?x=1&y=2#section")
        assert result == "https://example.com/a?x=1&y=2#section"

    @pytest.mark.parametrize(
        "bad_url",
        [
            "ftp://files.example.com/x",
            "javascript:alert(1)",
            "file:///etc/passwd",
            "",
            "   ",
            "http://user:pass@evil.com/",
            "http://999.10.1.1/",
            "https://" + "a" * 260 + ".com/",
            "https://example.com/" + "x" * 2100,
        ],
    )
    def test_rejects_invalid_or_unsafe_urls(self, bad_url: str) -> None:
        with pytest.raises(URLValidationError):
            normalize_url(bad_url)

    def test_rejects_non_string_input(self) -> None:
        with pytest.raises(URLValidationError):
            normalize_url(None)


class TestIsPublicAddress:
    @pytest.mark.parametrize(
        "address",
        ["127.0.0.1", "10.0.0.5", "172.16.0.1", "192.168.1.10",
         "169.254.169.254", "0.0.0.0", "::1", "224.0.0.1"],
    )
    def test_non_public_addresses_blocked(self, address: str) -> None:
        assert is_public_address(address) is False

    @pytest.mark.parametrize("address", ["8.8.8.8", "1.1.1.1", "93.184.216.34"])
    def test_public_addresses_allowed(self, address: str) -> None:
        assert is_public_address(address) is True


class TestResolveHostnameSafely:
    @pytest.mark.parametrize(
        "url",
        [
            "http://127.0.0.1/admin",
            "http://192.168.0.1/login",
            "http://169.254.169.254/latest/meta-data",
            "http://10.1.2.3/internal",
        ],
    )
    def test_private_ip_hosts_are_blocked(self, url: str) -> None:
        with pytest.raises(SSRFBlockedError):
            guard_url_for_lookup(url)

    def test_public_literal_ip_passes(self) -> None:
        resolution = resolve_hostname_safely("8.8.8.8")
        assert resolution.addresses == ("8.8.8.8",)
