"""Model loading, ensemble prediction, and explainability (Milestones 4-5).

Loads the Joblib artifacts produced by ``ml/training/train_model.py`` once per
process and exposes a thread-safe prediction API. Feature extraction uses the
canonical ``app.ml.features`` module, so live inference consumes exactly the
same feature vector as training.
"""

from __future__ import annotations

import json
import logging
import threading
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from app.config import get_settings
from app.ml.features import FEATURE_NAMES, extract_features

logger = logging.getLogger("phishguard.ml")

MODEL_FILE_NAMES = ("random_forest", "xgboost")

# Human-readable descriptions used by the explanation engine.
FEATURE_DESCRIPTIONS: dict[str, tuple[str, str]] = {
    "url_length": ("URL length in characters", "unusually long URLs often hide payloads or lookalike paths"),
    "hostname_length": ("hostname length", "long hostnames frequently indicate auto-generated phishing domains"),
    "path_length": ("path length", "deep paths are often used to imitate legitimate login flows"),
    "query_length": ("query string length", "long query strings can smuggle session tokens or redirect targets"),
    "num_dots": ("dot count", "excessive subdomains/dots are a common obfuscation technique"),
    "num_hyphens": ("hyphen count", "hyphen-heavy URLs often mimic brand names (e.g. secure-login)"),
    "num_underscores": ("underscore count", "underscores are rare in legitimate URLs"),
    "num_slashes": ("slash count", "deeply nested paths can imitate trusted site structure"),
    "num_digits": ("digit count", "digit-heavy URLs often come from auto-generated phishing kits"),
    "digit_ratio": ("digit-to-length ratio", "a high digit ratio suggests generated or obfuscated URLs"),
    "num_special_chars": ("special character count", "unusual symbols can obfuscate the real destination"),
    "hostname_entropy": ("hostname randomness (entropy)", "random-looking hostnames are typical of throwaway phishing domains"),
    "num_subdomains": ("subdomain count", "stacked subdomains frequently disguise the true registered domain"),
    "subdomain_hyphens": ("hyphens inside subdomains", "hyphenated subdomains often imitate legitimate services"),
    "tld_length": ("top-level domain length", "uncommon long TLDs are cheap and popular for phishing"),
    "num_params": ("query parameter count", "many parameters may encode tracking or redirect payloads"),
    "has_ip_host": ("IP address used as host", "legitimate sites rarely use raw IP addresses"),
    "uses_https": ("HTTPS scheme", "absence of HTTPS removes transport encryption for credentials"),
    "has_at_symbol": ("@ symbol in URL", "the @ symbol can make browsers ignore the displayed host"),
    "has_double_slash_redirect": ("// redirect inside path", "embedded // often hides a redirect to another site"),
    "has_non_default_port": ("non-default port", "uncommon ports are typical of hosted phishing kits"),
    "has_hex_encoding": ("percent-encoded characters", "hex encoding can disguise malicious path content"),
    "has_punycode": ("punycode (xn--) host", "punycode enables lookalike internationalized domain spoofing"),
    "suspicious_keyword_count": ("phishing keyword hits", "words like login/verify/secure are classic credential lures"),
    "brand_in_hostname_mismatch": ("brand name outside registered domain", "a known brand inside a foreign domain is a strong impersonation signal"),
    "is_shortening_service": ("URL shortener", "shorteners hide the final destination from the user"),
}

# Features where a LOW value raises risk (absence is suspicious).
LOW_VALUE_RISK_FEATURES = frozenset({"uses_https"})

# Continuous features are only "raises risk" above a plainly unusual
# value; below it they are neutral/lowering instead of every non-zero
# length being reported as suspicious.
RISK_THRESHOLDS: dict[str, float] = {
    "url_length": 75,
    "hostname_length": 30,
    "path_length": 40,
    "query_length": 30,
    "num_dots": 4,
    "num_hyphens": 3,
    "num_underscores": 1,
    "num_slashes": 5,
    "num_digits": 6,
    "digit_ratio": 0.15,
    "num_special_chars": 4,
    "hostname_entropy": 3.8,
    "num_subdomains": 2,
    "subdomain_hyphens": 1,
    "tld_length": 6,
    "num_params": 3,
    "suspicious_keyword_count": 1,
}


@dataclass
class PredictionResult:
    """Structured ensemble prediction with explanation payload."""

    features: dict[str, float]
    probabilities: dict[str, float]
    phishing_probability: float
    classification: str
    risk_score: float
    risk_category: str
    best_model: str
    explanation: list[dict[str, Any]] = field(default_factory=list)
    guidance: list[str] = field(default_factory=list)


class MLEngine:
    """Lazy, thread-safe loader and predictor for the trained artifacts."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._models: dict[str, Any] = {}
        self._metadata: dict[str, Any] = {}
        self._loaded = False
        self._load_error: str | None = None

    @property
    def model_dir(self) -> Path:
        return Path(get_settings().model_dir)

    def _load(self) -> None:
        with self._lock:
            if self._loaded:
                return
            self._models = {}
            self._metadata = {}
            self._load_error = None
            try:
                for name in MODEL_FILE_NAMES:
                    artifact = self.model_dir / f"{name}.joblib"
                    if not artifact.exists():
                        raise FileNotFoundError(
                            f"Model artifact missing: {artifact}"
                        )
                    self._models[name] = joblib.load(artifact)
                metadata_path = self.model_dir / "model_metadata.json"
                if metadata_path.exists():
                    self._metadata = json.loads(
                        metadata_path.read_text(encoding="utf-8")
                    )
                logger.info("Loaded %d model artifact(s)", len(self._models))
            except Exception as exc:  # noqa: BLE001 - surface as status
                self._load_error = str(exc)
                logger.warning("ML artifacts unavailable: %s", exc)
            finally:
                self._loaded = True

    def reload(self) -> None:
        """Force re-loading artifacts (used by tests and after retraining)."""
        with self._lock:
            self._loaded = False
        self._load()

    @property
    def status(self) -> str:
        self._load()
        if self._models:
            return "ready"
        return "models_not_trained"

    @property
    def load_error(self) -> str | None:
        self._load()
        return self._load_error

    @property
    def metadata(self) -> dict[str, Any]:
        self._load()
        return dict(self._metadata)

    @property
    def best_model(self) -> str:
        metadata = self.metadata
        return str(metadata.get("best_model_by_roc_auc") or "ensemble")

    def is_ready(self) -> bool:
        self._load()
        return bool(self._models)

    def _feature_importances(self) -> dict[str, float]:
        """Average global feature importance across loaded models."""
        totals = np.zeros(len(FEATURE_NAMES), dtype=np.float64)
        counted = 0
        for model in self._models.values():
            importances = getattr(model, "feature_importances_", None)
            if importances is None:
                continue
            arr = np.asarray(importances, dtype=np.float64)
            total = arr.sum()
            if total > 0:
                totals += arr / total
                counted += 1
        if counted == 0:
            return {name: 0.0 for name in FEATURE_NAMES}
        averaged = totals / counted
        return {
            name: float(averaged[idx]) for idx, name in enumerate(FEATURE_NAMES)
        }

    def _build_explanation(
        self, features: dict[str, float]
    ) -> list[dict[str, Any]]:
        """Rank the observed features that most influence this prediction."""
        importances = self._feature_importances()
        contributions: list[dict[str, Any]] = []

        for name in FEATURE_NAMES:
            value = features[name]
            importance = importances.get(name, 0.0)
            description, risk_note = FEATURE_DESCRIPTIONS.get(
                name, (name.replace("_", " "), "")
            )

            direction = "neutral"
            if name in LOW_VALUE_RISK_FEATURES:
                direction = "raises_risk" if value < 0.5 else "lowers_risk"
            elif name in RISK_THRESHOLDS:
                direction = (
                    "raises_risk"
                    if value > RISK_THRESHOLDS[name]
                    else "lowers_risk"
                )
            elif importance > 0:
                # Binary flags (IP host, @, punycode, shortener, ...).
                direction = "raises_risk" if value > 0 else "lowers_risk"

            contributions.append(
                {
                    "feature": name,
                    "value": round(float(value), 4),
                    "importance": round(float(importance), 4),
                    "direction": direction,
                    "explanation": (
                        f"{description}: {value:g}. "
                        + (risk_note.capitalize() + "." if direction == "raises_risk" else "")
                    ).strip(),
                    "_score": importance * (1.0 if direction == "raises_risk" else 0.25),
                }
            )

        contributions.sort(key=lambda item: item["_score"], reverse=True)
        for item in contributions:
            item.pop("_score", None)
        return contributions[:8]

    @staticmethod
    def _build_guidance(
        classification: str, risk_score: float
    ) -> list[str]:
        """Plain-language precautions paired with every prediction."""
        guidance = [
            "PhishGuard AI estimates risk indicators only — no automated scan can guarantee a website is safe.",
            "The submitted URL was analyzed lexically and was never visited, rendered, or executed.",
        ]
        if classification == "phishing":
            guidance.extend(
                [
                    "Do not enter credentials, payment details, or personal information on this site.",
                    "Do not download files from this link; verify the sender through an independent channel.",
                ]
            )
        elif classification == "suspicious":
            guidance.extend(
                [
                    "Treat this link cautiously: confirm the registered domain matches the organization it claims to be.",
                    "If you arrived from an email or message, contact the organization via its official website instead.",
                ]
            )
        else:
            guidance.append(
                "Low lexical risk detected, but always verify the domain before entering sensitive information."
            )
        guidance.append(f"Combined risk score: {risk_score:.0f}/100.")
        return guidance

    def predict(self, url: str) -> PredictionResult:
        """Run ensemble inference for a normalized URL."""
        self._load()
        if not self._models:
            raise RuntimeError(
                "ML models are not trained yet. Run ml/training/train_model.py "
                "with the backend virtualenv active."
            )

        features = extract_features(url)
        vector = np.array(
            [[features[name] for name in FEATURE_NAMES]], dtype=np.float64
        )

        probabilities: dict[str, float] = {}
        for name, model in self._models.items():
            proba = model.predict_proba(vector)[0][1]
            probabilities[name] = round(float(proba), 4)

        ensemble_probability = float(np.mean(list(probabilities.values())))
        risk_score = round(ensemble_probability * 100, 1)

        if risk_score >= 70:
            classification, risk_category = "phishing", "High"
        elif risk_score >= 30:
            classification, risk_category = "suspicious", "Medium"
        else:
            classification, risk_category = "legitimate", "Low"

        return PredictionResult(
            features=features,
            probabilities=probabilities,
            phishing_probability=round(ensemble_probability, 4),
            classification=classification,
            risk_score=risk_score,
            risk_category=risk_category,
            best_model=self.best_model,
            explanation=self._build_explanation(features),
            guidance=self._build_guidance(classification, risk_score),
        )


ml_engine = MLEngine()
