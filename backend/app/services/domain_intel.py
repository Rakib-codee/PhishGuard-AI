"""SSRF-guarded domain intelligence: DNS, TLS, and WHOIS metadata (Milestone 5).

This service is strictly opt-in per scan. It never fetches URL content, never
follows redirects, and every hostname passes through
``app.security.ssrf.resolve_hostname_safely`` before any lookup. All checks
have short timeouts and fail closed into an ``unavailable``/``blocked`` status
instead of raising.
"""

from __future__ import annotations

import logging
import socket
import ssl
from datetime import datetime, timezone
from typing import Any

import dns.exception
import dns.resolver

from app.ml.features import registered_domain
from app.security.ssrf import SSRFBlockedError, resolve_hostname_safely
from app.security.url_sanitizer import URLValidationError, normalize_url
from urllib.parse import urlsplit

logger = logging.getLogger("phishguard.domain_intel")

DNS_TIMEOUT_SECONDS = 3.0
TLS_TIMEOUT_SECONDS = 4.0
TLS_PORT = 443


def _lookup_mx(hostname: str) -> tuple[int | None, list[str]]:
    """Count MX records with a bounded timeout.

    A definitive "no MX" answer returns 0 (so the risk adjustment can
    fire); a timeout or resolver failure returns None (unknown).
    A records are not re-resolved here: the caller already holds the
    SSRF-validated addresses from ``resolve_hostname_safely``.
    """
    findings: list[str] = []
    resolver = dns.resolver.Resolver()
    resolver.lifetime = DNS_TIMEOUT_SECONDS
    resolver.timeout = DNS_TIMEOUT_SECONDS

    try:
        mx_answers = resolver.resolve(hostname, "MX")
        return len(list(mx_answers)), findings
    except (dns.resolver.NoAnswer, dns.resolver.NXDOMAIN):
        findings.append("No MX records found (domain may not accept email).")
        return 0, findings
    except (dns.exception.DNSException, ValueError):
        findings.append("MX lookup unavailable.")
        return None, findings


def _inspect_tls(
    hostname: str, addresses: list[str]
) -> dict[str, Any]:
    """Open a TLS handshake to read certificate metadata only (no HTTP).

    Connects to an SSRF-validated IP address (never re-resolves the
    hostname, which would reopen a DNS-rebinding window) while using
    the hostname for SNI and certificate verification.
    ``tls_available`` is False when no validated address completes a
    handshake, so the risk adjustment in ``services.risk`` can fire.
    """
    result: dict[str, Any] = {
        "tls_available": False,
        "tls_issuer": None,
        "tls_days_until_expiry": None,
        "tls_self_signed": None,
    }
    context = ssl.create_default_context()
    cert = None
    for address in addresses:
        try:
            with socket.create_connection(
                (address, TLS_PORT), timeout=TLS_TIMEOUT_SECONDS
            ) as sock:
                with context.wrap_socket(
                    sock, server_hostname=hostname
                ) as tls:
                    cert = tls.getpeercert()
            break
        except (ssl.SSLError, socket.error, OSError) as exc:
            logger.info(
                "TLS inspection unavailable for %s via %s: %s",
                hostname,
                address,
                exc,
            )
    if cert is None:
        return result

    result["tls_available"] = True

    issuer_parts = cert.get("issuer", ())
    issuer = next(
        (
            value
            for group in issuer_parts
            for key, value in group
            if key == "organizationName"
        ),
        None,
    )
    result["tls_issuer"] = issuer

    not_after = cert.get("notAfter")
    if not_after:
        expiry = datetime.strptime(not_after, "%b %d %H:%M:%S %Y %Z").replace(
            tzinfo=timezone.utc
        )
        result["tls_days_until_expiry"] = (expiry - datetime.now(timezone.utc)).days

    subject_parts = cert.get("subject", ())
    subject_cn = next(
        (
            value
            for group in subject_parts
            for key, value in group
            if key == "commonName"
        ),
        None,
    )
    result["tls_self_signed"] = bool(
        subject_cn and issuer and subject_cn.lower() in issuer.lower()
    ) or (issuer is None and subject_cn is not None)
    return result


def _lookup_whois(domain: str) -> tuple[int | None, list[str]]:
    """Best-effort WHOIS domain age lookup (often rate-limited or blocked)."""
    findings: list[str] = []
    try:
        import whois  # python-whois, imported lazily (slow module import)
    except ImportError:
        findings.append("WHOIS library unavailable in this environment.")
        return None, findings

    try:
        record = whois.whois(domain)
    except Exception as exc:  # noqa: BLE001 - WHOIS fails in many ways
        findings.append(f"WHOIS lookup failed: {type(exc).__name__}.")
        return None, findings

    creation = getattr(record, "creation_date", None)
    if isinstance(creation, list):
        candidates: list[datetime] = []
        for entry in creation:
            if isinstance(entry, datetime):
                if entry.tzinfo is None:
                    entry = entry.replace(tzinfo=timezone.utc)
                candidates.append(entry)
        creation = min(candidates, default=None)
    if not isinstance(creation, datetime):
        findings.append("WHOIS creation date not published for this domain.")
        return None, findings

    if creation.tzinfo is None:
        creation = creation.replace(tzinfo=timezone.utc)
    age_days = (datetime.now(timezone.utc) - creation).days
    return age_days, findings


def analyze_domain(url: str) -> dict[str, Any]:
    """Run guarded DNS, TLS, and WHOIS checks for a normalized URL.

    Returns a dictionary matching ``DomainIntelResult``. The function never
    raises; failures are reported through the ``status``/``error`` fields.
    """
    try:
        normalized = normalize_url(url)
        hostname = urlsplit(normalized).hostname or ""
    except URLValidationError as exc:
        return {"status": "unavailable", "error": str(exc), "findings": []}

    findings: list[str] = []
    try:
        resolution = resolve_hostname_safely(hostname)
        addresses = list(resolution.addresses)
    except SSRFBlockedError as exc:
        return {
            "status": "blocked",
            "hostname": hostname,
            "error": str(exc),
            "findings": [
                "Domain intelligence blocked by SSRF protections (non-public address)."
            ],
        }

    dns_mx, dns_findings = _lookup_mx(hostname)
    findings.extend(dns_findings)

    tls = _inspect_tls(hostname, addresses)
    if tls["tls_available"]:
        if tls["tls_days_until_expiry"] is not None and tls["tls_days_until_expiry"] < 0:
            findings.append("TLS certificate is expired.")
        if tls["tls_self_signed"]:
            findings.append("TLS certificate appears self-signed.")
    else:
        findings.append("TLS handshake unavailable on port 443.")

    domain_age, whois_findings = _lookup_whois(registered_domain(normalized))
    findings.extend(whois_findings)
    if domain_age is not None and domain_age < 30:
        findings.append(
            f"Domain registered only {domain_age} day(s) ago — newly registered domains carry elevated phishing risk."
        )

    return {
        "status": "completed",
        "hostname": hostname,
        "resolved_addresses": addresses,
        "dns_mx_records": dns_mx,
        "tls_available": tls["tls_available"],
        "tls_issuer": tls["tls_issuer"],
        "tls_days_until_expiry": tls["tls_days_until_expiry"],
        "tls_self_signed": tls["tls_self_signed"],
        "domain_age_days": domain_age,
        "findings": findings,
        "error": None,
    }
