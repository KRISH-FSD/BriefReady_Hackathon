"""Summarise the manual public-brief audit without publishing client text."""
from pathlib import Path
import json

records = json.loads(Path(__file__).with_name("public-audit.json").read_text())
assert len({r["sha256"] for r in records}) == len(records)
for group in ("development", "held"):
    rows = [r for r in records if r["group"] == group]
    expected = sum(len(r["labels"]) for r in rows)
    for stage in ("before", "after"):
        for mode in ("automatic", "including suggestions"):
            matched = predicted = 0
            for row in rows:
                hits, count = row[stage]["automatic"]
                if mode != "automatic":
                    more, extra = row[stage]["suggestion_increment"]
                    hits += more
                    count += extra
                assert 0 <= hits <= min(count, len(row["labels"]))
                matched += hits
                predicted += count
            print(group, stage, mode, matched, predicted, expected,
                  f"P={matched/predicted:.1%} R={matched/expected:.1%}")
