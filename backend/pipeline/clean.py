# Project brief (AI) step 2 of 5: clean the data.
"""Normalize records, deduplicate source IDs and filter training-only extreme outliers."""
import numpy as np
import pandas as pd
from .gather import FEATURES, HELD_OUT, specimen_id

def clean(records):
    table = pd.DataFrame([dict(**r.measurements, specimen_id=specimen_id(r.key), group=r.group, label=r.label) for r in records])
    original = len(table)
    table = table.drop_duplicates("specimen_id").set_index("specimen_id")
    table[FEATURES] = table[FEATURES].replace([np.inf, -np.inf], np.nan)
    test_mask = table.group.isin(HELD_OUT)
    train, test = table.loc[~test_mask], table.loc[test_mask]
    # Apply conservative outer fences to shape measurements only. Rare colours carry class information.
    shape = train[["elongation", "aspect_rat"]]
    lower, upper = shape.quantile(.25), shape.quantile(.75)
    spread = upper - lower
    keep = ~((shape < lower - 3 * spread) | (shape > upper + 3 * spread)).any(axis=1)
    return train.loc[keep], test, {"valid_rows": original, "duplicates_removed": original - len(table),
        "training_outliers_removed": int((~keep).sum()), "missing_measurements": int(table[FEATURES].isna().sum().sum())}

