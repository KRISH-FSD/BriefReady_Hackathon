"""Offline overlap and annotation audit. No client or corpus text in output."""
from collections import Counter
from corpora import ROOT, sheet, workbook, pure, sentences
import hashlib
import json
from pathlib import Path

def key(value):
    return " ".join(value.casefold().split())

seen = set()
for name in ["DS1", "DS2", "DS3", "DS4"]:
    header, *rows = sheet(name)
    texts = {key(row["A"]) for row in rows}
    print(name, "within duplicates", len(rows)-len(texts), "earlier overlap", len(texts & seen))
    seen.update(texts)

# The companion evaluation exports repeat DS1. Never treat them as fresh projects.
reference = list(sheet("DS1"))[1:]
for path in sorted((ROOT / "DS1_Evaluation").glob("*.xlsx")):
    header, *rows = workbook(path)
    col = next(k for k,v in header.items() if v in {"ReqTxt","Requirement_text"})
    print(path.name[:3], "aligned with DS1", sum(key(x.get(col,"")) == key(y["A"]) for x,y in zip(rows,reference)), "/", len(rows))
    if col == "A":
        print("non-empty annotations", {c:sum(bool(r.get(c,"").strip(" -*")) for r in rows) for c in "CDEFGHIJKL"})

print("PURE cross-corpus overlap",len({key(t) for t in pure()} & seen))
for split in ("train","dev","test"):
    print(split,Counter(t[7] for s in sentences(split) for t in s if t[7] in {"obj","conj","compound","nsubj:pass"}))

# Detect normalized leakage across existing controlled evaluation batches.
used=set()
for name in ["generalization","transfer-check","blind-check","unseen-check"]:
    data=json.loads(Path(__file__).with_name(name+".json").read_text(encoding="utf8"))
    keys=[key(s) for s,_ in data]
    print(name,hashlib.sha256(json.dumps(data).encode()).hexdigest()[:16])
    assert len(set(keys))==len(keys) and not used.intersection(keys)
    used.update(keys)
