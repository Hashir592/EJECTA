# Project brief (AI) step 3 of 5: build the features the model learns from.
"""Construct the persisted, measurement-only preprocessing graph."""
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler
from .gather import FEATURES

def preprocessing():
    log_features = ["contrast", "dissimilarity", "elongation"]
    log_transform = Pipeline([("median", SimpleImputer(strategy="median")), ("log1p", FunctionTransformer(np.log1p))])
    columns = ColumnTransformer([("texture", log_transform, log_features),
        ("other", SimpleImputer(strategy="median"), [f for f in FEATURES if f not in log_features])])
    return Pipeline([("measurements", columns), ("scale", StandardScaler())])

