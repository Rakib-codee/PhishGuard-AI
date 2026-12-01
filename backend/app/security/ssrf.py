"""SSRF protection guards for optional domain-intelligence lookups (Milestone 5).

Domain intelligence (DNS, TLS, WHOIS) is the only part of PhishGuard AI that
may perform outbound network activity, and it only ever queries infrastructure
metadata about a hostname — it never fetches URL content, never follows
redirects, and refuses private/loopback/link-local/reserved address space.
"""

from __future__ import annotations

import ipaddress
import socket
from dataclasses import dataclass, field

from app.security.url_sanitizer import normalize_url
from urllib.parse import urlsplit


class SSRFBlockedError(ValueError):
    """Raised when a hostname resolves to a blocked (non-public) address."""


@dataclass(frozen=True)
class SafeResolution:
    """Result of a guarded DNS resolution."""

    hostname: str
    addresses: tuple[str, ...] = field(default_factory=tuple)


def is_public_address(address: str) -> bool:
    """Return True only for globally routable, non-reserved IP addresses."""
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return False
    return not (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def resolve_hostname_safely(
    hostname: str, *, timeout_seconds: float = 3.0
) -> SafeResolution:
    """Resolve a hostname to public IPs only, enforcing SSRF restrictions.

    Every resolved address is validated; if ANY address is non-public the
    hostname is rejected outright to prevent DNS-rebinding style mixed answers.
    """
    if not hostname or len(hostname) > 253:
        raise SSRFBlockedError("Hostname is missing or invalid.")

    # Literal IP hostnames never reach DNS; validate them directly.
    try:
        ip = ipaddress.ip_address(hostname)
    except ValueError:
        ip = None
    if ip is not None:
        if not is_public_address(hostname):
            raise SSRFBlockedError(
                "IP-based hosts in private, loopback, link-local, or reserved "
                "ranges are never contacted."
            )
        return SafeResolution(hostname=hostname, addresses=(str(ip),))

    previous_timeout = socket.getdefaulttimeout()
    socket.setdefaulttimeout(timeout_seconds)
    try:
        infos = socket.getaddrinfo(hostname, None, proto=socket.IPPROTO_TCP)
    except socket.gaierror as exc:
        raise SSRFBlockedError(f"Hostname could not be resolved: {exc}") from exc
    finally:
        socket.setdefaulttimeout(previous_timeout)

    addresses = tuple(sorted({info[4][0] for info in infos}))
    if not addresses:
        raise SSRFBlockedError("Hostname resolved to no addresses.")

    blocked = [addr for addr in addresses if not is_public_address(addr)]
    if blocked:
        raise SSRFBlockedError(
            "Hostname resolves to a private, loopback, link-local, or reserved "
            "address and is blocked by SSRF protections."
        )

    return SafeResolution(hostname=hostname, addresses=addresses)


def guard_url_for_lookup(url: str) -> str:
    """Normalize a URL and return its hostname only if SSRF-safe to query."""
    normalized = normalize_url(url)
    hostname = urlsplit(normalized).hostname or ""
    resolve_hostname_safely(hostname)
    return hostname
