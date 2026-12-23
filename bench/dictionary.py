import json
from corpora import ROOT, sheet

header, *rows = sheet("SmellyWordsDictionary")
assert [header[k] for k in "BCDFH"] == ["word","Subjective Language","Ambiguous Adv, Adj","Open-ended, Non-verifiable terms","Irrelevant"]
groups = {}
for key, col, reviewed in [
    ("quantity","F","many multiple several various limited"),
    ("frequency","D","often sometimes usually regularly typically"),
    ("quality","C","efficient good strong useful high low basic large small")]:
    marked = {r["B"].lower() for r in rows if r.get(col)=="T" and r.get("H")!="T" and r.get("B")}
    groups[key] = sorted(marked.intersection(reviewed.split()))
    assert groups[key]


# Same logical fields, different physical order in DS4.
seen = set()
vocab = set()
# Only development annotations may supply new terms. Require category agreement.
reviewed = {"G": ("superlative", "best highest lowest simplest greatest"),
            "H": ("comparison", "higher greater lower better longer shorter faster less more"),
            "I": ("negation", "not no never"),
            "F": ("extent", "full possible"),
            "C": ("quality", "standard relevant sufficient")}
by_column = {col:set() for col in reviewed}
for name in ["DS1","DS2","DS3","DS4"]:
    header,*data = sheet(name)
    cols = "JFHI" if name=="DS4" else "CDEF"
    for col, prefix in zip(cols,["subjective","ambigu","loop","open" if name!="DS1" else "nonver"]):
        assert header[col].lower().startswith(prefix)
    unique = annotated = 0
    for row in data:
        key = " ".join(row["A"].casefold().split())
        if key in seen:
            continue
        seen.add(key)
        unique += 1
        labels = {v.strip().lower() for col in cols for v in row.get(col,"").split("*") if v.strip() not in ("","-")}
        annotated += bool(labels)
        if name in ("DS1","DS2"):
            vocab.update(labels)
            for col in reviewed:
                by_column[col].update(v.strip().casefold() for v in row.get(col,"").split("*"))
    print(name, unique, "unique new rows,", annotated, "with selected annotations")
for col, (group, allowed) in reviewed.items():
    words = by_column[col].intersection(allowed.split())
    assert words
    groups[group] = sorted(set(groups.get(group, [])) | words)
groups["criteria"] = sorted(vocab.intersection({"appropriate","suitable","sufficient","adequate","reasonable"}))
assert groups["criteria"]
(ROOT.parent/"frontend/src/qualityTerms.json").write_text(json.dumps(groups,indent=2)+"\n",encoding="utf8")
