import json
from corpora import ROOT, sheet

header, *rows = sheet("SmellyWordsDictionary")
assert [header[k] for k in "BCDFH"] == ["word","Subjective Language","Ambiguous Adv, Adj","Open-ended, Non-verifiable terms","Irrelevant"]
groups = {}
for key, col, reviewed in [
    ("quantity","F","many multiple several various"),
    ("frequency","D","often sometimes usually regularly typically"),
    ("quality","C","efficient good strong useful")]:
    marked = {r["B"].lower() for r in rows if r.get(col)=="T" and r.get("H")!="T" and r.get("B")}
    groups[key] = sorted(marked.intersection(reviewed.split()))
    assert groups[key]
(ROOT.parent/"frontend/src/qualityTerms.json").write_text(json.dumps(groups,indent=2)+"\n",encoding="utf8")
