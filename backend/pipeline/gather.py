# Project brief (AI) step 1 of 5: gather the VolcAshDB data and check it.
"""Gather a checksum-verified VolcAshDB release and validate source records."""
import csv
import hashlib
import io
import logging
from pathlib import Path
from typing import Literal
from urllib.request import urlopen
from pydantic import BaseModel, Field, ValidationError

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "volcash.csv"
ARTIFACT = ROOT / "artifacts" / "volcash-v1.joblib"
URL = (
    "https://raw.githubusercontent.com/dbenet-max/volcashdb_classification/"
    "fe85f6c6abd05efb643fca8892826810cc0a4277/qia_processed.csv"
)
SHA = "095b1ca93fdb70247899f9fd6459933841896ad49e4834e18f7ec828c4ada645"
AshClass = Literal["Altered material", "Free-crystal", "Juvenile", "Lithic"]
FEATURES = (
    "convexity rectangularity elongation roundness circularity_cioni circularity_dellino "
    "eccentricity_moments eccentricity_ellipse solidity aspect_rat compactness circ_rect "
    "comp_elon circ_elon rect_comp contrast dissimilarity homogeneity energy correlation asm "
    "blue_mean blue_std blue_mode green_mean green_std green_mode red_mean red_std red_mode "
    "hue_mean hue_std saturation_mean saturation_std saturation_mode value_mean value_std value_mode luminance"
).split()
HELD_OUT = {"ME-DB2", "SG-DB1", "SG-DB2"}

class Particle(BaseModel):
    key: str = Field(min_length=1)
    group: str = Field(min_length=1)
    label: AshClass
    measurements: dict[str, float | None]

def gather():
    if RAW.exists():
        data = RAW.read_bytes()
    else:
        with urlopen(URL, timeout=45) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != SHA:
        raise ValueError("VolcAshDB source digest mismatch")
    if not RAW.exists():
        RAW.parent.mkdir(parents=True, exist_ok=True)
        RAW.write_bytes(data)
    records = []
    rejected = 0
    for i, row in enumerate(csv.DictReader(io.StringIO(data.decode("utf-8-sig"))), 2):
        try:
            records.append(Particle(key=row[""].strip(), group=row["Eruptions"].strip(),
                label=row["Main type"].strip(), measurements={f: row[f].strip() or None for f in FEATURES}))
        except (ValidationError, KeyError, ValueError):
            logging.warning("Rejected malformed record on source line %s", i)
            rejected += 1
    return records, rejected

def specimen_id(key):
    return "EJ-" + hashlib.sha256(key.encode()).hexdigest()[:12].upper()

