"""Reproduce the curated EJECTA catalog. Requires Python 3.11+ and Pillow.

Use HTTP byte ranges to read individual PNGs from the 5.8 GB Figshare ZIP.
The archive revision and upstream measurement-table revision are pinned.
"""
import concurrent.futures
import csv
import hashlib
import io
import json
import struct
import tempfile
import time
import zipfile
import zlib
from collections import defaultdict
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "frontend/public/specimens"
SOURCE_TABLE = "https://raw.githubusercontent.com/dbenet-max/volcashdb_classification/fe85f6c6abd05efb643fca8892826810cc0a4277/qia_processed.csv"
ARCHIVE = "https://ndownloader.figshare.com/files/52054592"
# Prefix changes between the original ML table and the later Figshare archive.
PREFIX = {"ME-DB2": "MEA-22post-DB2_1_", "SG-DB1": "SOG-6-DB1_1_", "SG-DB2": "SOG-6-DB2_1_"}
VOLCANO = {"ME-DB2": "Merapi", "SG-DB1": "La Soufrière, Guadeloupe", "SG-DB2": "La Soufrière, Guadeloupe"}


def byte_range(start, end):
    for attempt in range(4):
        try:
            url = f"{ARCHIVE}?part={start}-{end}&attempt={time.time_ns()}"
            req = Request(url, headers={"Range": f"bytes={start}-{end}"})
            with urlopen(req, timeout=55) as response:
                if response.status != 206 or not response.headers["Content-Range"].startswith(f"bytes {start}-{end}/"):
                    raise ValueError("Archive server did not honor the byte range")
                data = response.read()
                if len(data) != end - start + 1:
                    raise ValueError("Incomplete archive range")
                return data
        except (OSError, ValueError):
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def archive_index():
    # ZIP64 central directory for this immutable Figshare file revision.
    cache = Path(tempfile.gettempdir()) / "ejecta-centraldir-v1.bin"
    if not cache.exists():
        cache.write_bytes(byte_range(5781108908, 5782704689))
    data = cache.read_bytes()
    entries = {}
    pos = 0
    while pos < len(data):
        fields = struct.unpack_from("<4s6H3I5H2I", data, pos)
        assert fields[0] == b"PK\x01\x02"
        name_len, extra_len, comment_len = fields[10:13]
        start = pos + 46
        name = data[start:start + name_len].decode()
        extra = data[start + name_len:start + name_len + extra_len]
        offset = fields[16]
        if offset == 0xffffffff:
            while extra:
                tag, length = struct.unpack_from("<HH", extra)
                if tag == 1:
                    offset = struct.unpack_from("<Q", extra, 4)[0]
                    break
                extra = extra[4 + length:]
        entries[name] = (offset, fields[8], fields[7], fields[4])
        pos = start + name_len + extra_len + comment_len
    return entries


def save_image(item, entry):
    offset, compressed_size, crc, method = entry
    block = byte_range(offset, offset + compressed_size + 1023)
    assert block[:4] == b"PK\x03\x04"
    name_len, extra_len = struct.unpack_from("<HH", block, 26)
    start = 30 + name_len + extra_len
    assert block[30:30 + name_len].decode() == item["archive_path"]
    content = block[start:start + compressed_size]
    if method == zipfile.ZIP_DEFLATED:
        content = zlib.decompress(content, -15)
    elif method != zipfile.ZIP_STORED:
        raise ValueError("Unexpected compression")
    assert zlib.crc32(content) == crc
    image = ImageOps.exif_transpose(Image.open(io.BytesIO(content)))
    image.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
    image.save(PUBLIC / f"{item['id']}.webp", quality=93, method=6, exif=b"")
    return image.size


def main():
    PUBLIC.mkdir(parents=True, exist_ok=True)
    (ROOT / "data").mkdir(exist_ok=True)
    with urlopen(SOURCE_TABLE) as response:
        rows = list(csv.DictReader(io.StringIO(response.read().decode("utf-8-sig"))))
    entries = archive_index()
    pools = defaultdict(list)
    for row in rows:
        eruption = row["Eruptions"]
        if eruption not in PREFIX:
            continue
        key = row[""]
        source_name = "particles/" + PREFIX[eruption] + key.removeprefix(eruption + "_") + ".png"
        if source_name in entries:
            public_id = "EJ-" + hashlib.sha256(key.encode()).hexdigest()[:12].upper()
            item = dict(id=public_id, volcano=VOLCANO[eruption], eruption=eruption,
                        image=f"/specimens/{public_id}.webp", magnification=key.split("_mf_")[-1].split("_")[0],
                        source_key=key, archive_path=source_name)
            pools[(row["Main type"], eruption)].append(item)
    selected = []
    for kind in sorted({key[0] for key in pools}):
        # Round-robin source groups before taking the next deterministic example.
        available = [sorted(pools[k], key=lambda i: i["id"]) for k in sorted(pools) if k[0] == kind]
        ordered = sorted(((i, items[i]) for items in available for i in range(len(items))), key=lambda p: p[0])
        selected.extend(item for _, item in ordered[:4])
    if len(selected) != 16:
        raise ValueError(f"Expected four examples for every class, got {len(selected)}: {list(pools)}")
    selected.sort(key=lambda i: i["id"])
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        futures = [(i, executor.submit(save_image, i, entries[i["archive_path"]])) for i in selected]
        for item, future in futures:
            item["width"], item["height"] = future.result()
            print(item["id"], item["eruption"], item["width"], item["height"], flush=True)
    (ROOT / "data/catalog.json").write_text(json.dumps(selected, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ROOT / "backend/artifacts/reference_ids.json").write_text(json.dumps([i["id"] for i in selected]), encoding="utf-8")
    public = [{k: v for k, v in i.items() if k not in ("source_key", "archive_path")} for i in selected]
    (PUBLIC / "catalog.json").write_text(json.dumps(public, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
