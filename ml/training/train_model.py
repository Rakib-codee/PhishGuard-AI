"""Random Forest & XGBoost training, evaluation, and serialization (Milestone 4).

Trains both classifiers on the domain-grouped splits produced by
``prepare_dataset.py``, evaluates them on the held-out test set, and persists
Joblib artifacts plus a JSON evaluation report consumed by the FastAPI
``/api/model/info`` and ``/api/model/metrics`` endpoints.

Feature extraction uses the canonical backend module
(``backend/app/ml/features.py``) to guarantee training/inference parity.

Usage:  python ml/training/train_model.py
Run from the repository root with the backend virtualenv active.
"""

from __future__ import annotations

import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from xgboost import XGBClassifier

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.ml.features import (  # noqa: E402
    FEATURE_NAMES,
    extract_feature_vector,
    feature_schema_document,
)

TRAIN_CSV = REPO_ROOT / "ml" / "datasets" / "train" / "train.csv"
TEST_CSV = REPO_ROOT / "ml" / "datasets" / "test" / "test.csv"
MODELS_DIR = REPO_ROOT / "ml" / "models"
EVALUATION_DIR = REPO_ROOT / "ml" / "evaluation"
RANDOM_SEED = 42


def vectorize(urls: pd.Series) -> np.ndarray:
    """Convert a column of URLs into the ordered feature matrix."""
    matrix = np.array([extract_feature_vector(url) for url in urls], dtype=np.float64)
    return matrix


def evaluate_model(
    name: str, model: object, x_test: np.ndarray, y_test: np.ndarray
) -> dict[str, object]:
    """Compute the full held-out evaluation metric set for one model."""
    predictions = model.predict(x_test)  # type: ignore[attr-defined]
    probabilities = model.predict_proba(x_test)[:, 1]  # type: ignore[attr-defined]

    tn, fp, fn, tp = confusion_matrix(y_test, predictions, labels=[0, 1]).ravel()
    fpr = fp / (fp + tn) if (fp + tn) else 0.0

    return {
        "model": name,
        "accuracy": round(float(accuracy_score(y_test, predictions)), 4),
        "precision": round(float(precision_score(y_test, predictions)), 4),
        "recall": round(float(recall_score(y_test, predictions)), 4),
        "f1_score": round(float(f1_score(y_test, predictions)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, probabilities)), 4),
        "false_positive_rate": round(float(fpr), 4),
        "confusion_matrix": {
            "true_negative": int(tn),
            "false_positive": int(fp),
            "false_negative": int(fn),
            "true_positive": int(tp),
        },
    }


def top_feature_importances(model: object, limit: int = 10) -> list[dict[str, object]]:
    """Return ranked feature importances for explanation surfaces."""
    importances = getattr(model, "feature_importances_", None)
    if importances is None:
        return []
    ranked = sorted(
        zip(FEATURE_NAMES, importances), key=lambda item: item[1], reverse=True
    )
    total = float(sum(importances)) or 1.0
    return [
        {
            "feature": name,
            "importance": round(float(value), 4),
            "percentage": round(100.0 * float(value) / total, 2),
        }
        for name, value in ranked[:limit]
    ]


def main() -> None:
    if not TRAIN_CSV.exists() or not TEST_CSV.exists():
        print("[error] Missing splits. Run ml/training/prepare_dataset.py first.")
        sys.exit(1)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    EVALUATION_DIR.mkdir(parents=True, exist_ok=True)

    train_frame = pd.read_csv(TRAIN_CSV)
    test_frame = pd.read_csv(TEST_CSV)
    print(f"[data] train={len(train_frame)} test={len(test_frame)}")

    print("[features] Extracting training features...")
    x_train = vectorize(train_frame["url"])
    y_train = train_frame["label"].to_numpy()
    print("[features] Extracting test features...")
    x_test = vectorize(test_frame["url"])
    y_test = test_frame["label"].to_numpy()

    models: dict[str, object] = {
        "random_forest": RandomForestClassifier(
            n_estimators=200,
            max_depth=None,
            min_samples_split=4,
            class_weight="balanced_subsample",
            n_jobs=-1,
            random_state=RANDOM_SEED,
        ),
        "xgboost": XGBClassifier(
            n_estimators=300,
            max_depth=8,
            learning_rate=0.1,
            subsample=0.9,
            colsample_bytree=0.9,
            eval_metric="logloss",
            n_jobs=-1,
            random_state=RANDOM_SEED,
        ),
    }

    evaluations: dict[str, dict[str, object]] = {}
    importances: dict[str, list[dict[str, object]]] = {}
    train_seconds: dict[str, float] = {}

    for name, model in models.items():
        started = time.perf_counter()
        print(f"[train] {name} ...")
        model.fit(x_train, y_train)  # type: ignore[attr-defined]
        train_seconds[name] = round(time.perf_counter() - started, 2)

        evaluations[name] = evaluate_model(name, model, x_test, y_test)
        importances[name] = top_feature_importances(model)

        artifact_path = MODELS_DIR / f"{name}.joblib"
        joblib.dump(model, artifact_path)
        print(f"[ok] Saved {artifact_path}")

    best_model = max(
        evaluations, key=lambda key: float(evaluations[key]["roc_auc"])
    )

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "random_seed": RANDOM_SEED,
        "dataset": {
            "train_rows": int(len(train_frame)),
            "test_rows": int(len(test_frame)),
            "features": len(FEATURE_NAMES),
            "split_strategy": "domain-grouped stratified (80/20)",
        },
        "training_seconds": train_seconds,
        "evaluations": evaluations,
        "top_feature_importances": importances,
        "best_model_by_roc_auc": best_model,
    }

    (MODELS_DIR / "feature_schema.json").write_text(
        json.dumps(feature_schema_document(), indent=2), encoding="utf-8"
    )
    (MODELS_DIR / "model_metadata.json").write_text(
        json.dumps(
            {
                "models": {
                    name: {
                        "artifact": f"{name}.joblib",
                        "algorithm": type(model).__name__,
                        "hyperparameters": {
                            key: (str(value) if not isinstance(value, (int, float, bool, str, type(None))) else value)
                            for key, value in model.get_params().items()  # type: ignore[attr-defined]
                            if key
                            in (
                                "n_estimators",
                                "max_depth",
                                "learning_rate",
                                "subsample",
                                "colsample_bytree",
                                "min_samples_split",
                                "class_weight",
                            )
                        },
                    }
                    for name, model in models.items()
                },
                "best_model_by_roc_auc": best_model,
                "random_seed": RANDOM_SEED,
                "trained_at": report["generated_at"],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (EVALUATION_DIR / "evaluation_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )

    print(json.dumps({k: v for k, v in evaluations.items()}, indent=2))
    print(f"[done] Best model by ROC-AUC: {best_model}")


if __name__ == "__main__":
    main()
