"""URL validation and safe normalization (Milestone 3).

All user-supplied URLs pass through ``normalize_url`` before feature
extraction, persistence, or any domain-intelligence lookup. Normalization is
purely lexical: the URL is never visited, rendered, or executed.
"""

from __future__ import annotations

import re
import unicodedata
from urllib.parse import quote, unquote, urlsplit, urlunsplit

MAX_URL_LENGTH = 2048
ALLOWED_SCHEMES = frozenset({"http", "https"})
_HOSTNAME_PATTERN = re.compile(
    r"^(?=.{1,253}\.?$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.?$",
    re.IGNORECASE,
)
_IPV4_PATTERN = re.compile(r"^(?:\d{1,3}\.){3}\d{1,3}$")


class URLValidationError(ValueError):
    """Raised when a submitted URL fails validation."""


def _strip_control_and_space(value: str) -> str:
    """Remove whitespace and control characters that can obfuscate parsing."""
    cleaned = "".join(
        char
        for char in value
        if unicodedata.category(char) not in ("Cc", "Cf", "Zs")
    )
    return cleaned.strip()


def _validate_hostname(hostname: str) -> str:
    if not hostname:
        raise URLValidationError("URL must include a hostname.")
    if len(hostname) > 253:
        raise URLValidationError("Hostname exceeds 253 characters.")
    if _IPV4_PATTERN.match(hostname):
        octets = hostname.split(".")
        if any(int(octet) > 255 for octet in octets):
            raise URLValidationError("IPv4 address octets must be within 0-255.")
        return hostname
    if hostname.startswith("0x"):
        raise URLValidationError("Obfuscated hexadecimal host addresses are not accepted.")
    if not _HOSTNAME_PATTERN.match(hostname):
        raise URLValidationError("Hostname contains invalid characters or structure.")
    return hostname.rstrip(".")


def normalize_url(raw_url: object) -> str:
    """Validate and normalize a user-submitted URL.

    Steps: trim, Unicode NFC normalization, control-character stripping,
    scheme enforcement (http/https only, defaulting to https), hostname
    lowercasing/validation, default-port removal, and safe path re-encoding.

    Returns the canonical URL string, or raises ``URLValidationError`` with a
    user-safe message. Never performs DNS resolution or network access.
    """
    if not isinstance(raw_url, str):
        raise URLValidationError("URL must be provided as text.")

    candidate = _strip_control_and_space(unicodedata.normalize("NFC", raw_url))
    if not candidate:
        raise URLValidationError("URL cannot be empty.")
    if len(candidate) > MAX_URL_LENGTH:
        raise URLValidationError(
            f"URL exceeds the maximum length of {MAX_URL_LENGTH} characters."
        )

    if "://" not in candidate:
        candidate = f"https://{candidate}"

    try:
        parts = urlsplit(candidate)
    except ValueError as exc:
        raise URLValidationError("URL could not be parsed.") from exc

    scheme = parts.scheme.lower()
    if scheme not in ALLOWED_SCHEMES:
        raise URLValidationError(
            "Only http:// and https:// URLs are supported. URLs are never visited automatically."
        )

    try:
        hostname = parts.hostname
        port = parts.port
    except ValueError as exc:
        raise URLValidationError("URL host or port is invalid.") from exc

    hostname = _validate_hostname((hostname or "").lower())

    if port is not None and not (1 <= port <= 65535):
        raise URLValidationError("Port must be between 1 and 65535.")

    # Reject embedded credentials (userinfo) to prevent lookalike host tricks
    # such as https://trusted.com@evil.tk/ being mistaken for trusted.com.
    if parts.username or parts.password:
        raise URLValidationError(
            "URLs containing embedded credentials (user:pass@host) are not accepted."
        )

    # Decode once then re-encode the path to neutralize mixed/invalid escapes.
    try:
        decoded_path = unquote(parts.path or "/", errors="strict")
    except Exception:
        decoded_path = parts.path or "/"
    safe_path = quote(decoded_path, safe="/:@!$&'()*+,;=-._~%")

    netloc = hostname
    default_port = (scheme == "http" and port == 80) or (
        scheme == "https" and port == 443
    )
    if port is not None and not default_port:
        netloc = f"{hostname}:{port}"

    return urlunsplit((scheme, netloc, safe_path, parts.query, parts.fragment))
