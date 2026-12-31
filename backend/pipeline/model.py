# Project brief (AI) step 4 of 5: train the model and save it.
"""Fit and atomically publish a versioned model and its held-out evaluation."""
import json
import logging
import os
import tempfile
from datetime import datetime, timezone
import joblib
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from .clean import clean
from .evaluate import evaluate
from .features import preprocessing
from .gather import ARTIFACT, FEATURES, HELD_OUT, SHA, gather

def train():
    # Keep the artifact portable when machines differ in optional Arrow support.
    with pd.option_context('mode.string_storage', 'python'):
        return fit_pipeline()

def fit_pipeline():
    records, rejected = gather()
    train_set, test, summary = clean(records)
    model = Pipeline([("preprocess", preprocessing()), ("classifier", LogisticRegression(class_weight="balanced", max_iter=3000, random_state=42))])
    model.fit(train_set[FEATURES], train_set.label)
    metrics = evaluate(model, test)
    metrics.update(model_version="volcash-lr-v1", created_at=datetime.now(timezone.utc).isoformat(),
        train_count=len(train_set), test_count=len(test), held_out=sorted(HELD_OUT),
        source_sha256=SHA, cleaning=dict(summary, rejected=rejected))
    bundle = dict(model=model, metrics=metrics, specimens=test[FEATURES+["label"]])
    ARTIFACT.parent.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=ARTIFACT.parent, delete=False) as temp:
        temp_path = temp.name
    try:
        joblib.dump(bundle, temp_path, compress=3)
        os.replace(temp_path, ARTIFACT)
    finally:
        if os.path.exists(temp_path):
            os.unlink(temp_path)
    manifest = dict(source_sha256=SHA,training=train_set.index.tolist(),held_out=test.index.tolist())
    (ARTIFACT.parent / "split.json").write_text(json.dumps(manifest), encoding="utf-8")
    (ARTIFACT.parent / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps({k:v for k,v in metrics.items() if k not in ("roc","confusion_matrix")}, indent=2))
    return metrics

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    train()

