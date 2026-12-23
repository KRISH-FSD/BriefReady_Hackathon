"""Build stratified spaCy training and dev DocBin files from BriefReady job datasets.

Supports seeding weak bootstrap ("silver") spans from browser-rule output combined with
backend spaCy dependency extraction, and rebuilding `.spacy` binaries after manual
span review in `freelancer_training_dataset.jsonl`.
"""

from __future__ import annotations

import argparse
import json
import random
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

from spacy.tokens import DocBin
from spacy.util import filter_spans

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = (
    "internet-marketing",
    "graphic-design",
    "web-development",
    "mobile-phone",
)
DANGLING_PREFIX = re.compile(r"^(?:with|including|for|to|of|and|or)\s+", re.I)
BID_NOISE = re.compile(
    r"^(?:your|our|my|the)\s+(?:proposed timeline|relevant experience|recommended approach|portfolio|resume|hourly rate|bids?)$|"
    r"^(?:examples?|trust|help|delivery)$",
    re.I,
)
SPAN_PRIORITY = {"EXCLUSION": 0, "TASK": 1, "CLIENT_ASSET": 2, "CONSTRAINT": 3, "UNCLEAR": 4}


def load_backend():
    """Import BriefReady's local spaCy pipeline and extraction helpers."""
    if str(ROOT) not in sys.path:
        sys.path.insert(0, str(ROOT))
    from backend import app as backend_app  # noqa: WPS433

    return backend_app


def is_clean_task_span(doc, span) -> bool:
    """Reject bare adjectives, adverbs, and bid-instruction fragments from TASK spans."""
    if span is None or len(span) == 0:
        return False
    text = span.text.strip()
    if len(text) < 2 or DANGLING_PREFIX.match(text) or BID_NOISE.match(text):
        return False
    if len(span) == 1 and span[0].pos_ in {"ADJ", "ADV", "DET", "PRON", "ADP", "CCONJ", "SCONJ", "PART"}:
        return False
    # Reject multi-word spans consisting only of modifiers/adjectives with no noun or verb.
    if not any(tok.pos_ in {"NOUN", "PROPN", "VERB"} for tok in span):
        return False
    return True


def seed_record(item: dict, backend_app) -> dict:
    """Merge filtered browser-rule spans with local spaCy candidates for one brief."""
    text = item["text"]
    doc = backend_app.nlp(text)
    merged: dict[tuple[int, int, str], dict] = {}

    for sp in item.get("rule_spans", []):
        start, end, label = sp["start"], sp["end"], sp["label"]
        aligned = doc.char_span(start, end, label=label, alignment_mode="contract")
        if aligned is None:
            continue
        if label == "TASK" and not is_clean_task_span(doc, aligned):
            continue
        key = (aligned.start_char, aligned.end_char, label)
        merged[key] = {
            "start": aligned.start_char,
            "end": aligned.end_char,
            "label": label,
            "text": aligned.text,
            "sublabel": sp.get("sublabel", label),
            "source": "browser_rules",
        }

    eligible_clauses = list(backend_app.project_clauses(text))
    for quote in dict.fromkeys(backend_app.phrases(text)):
        if not 2 <= len(quote) <= 150 or text.count(quote) != 1:
            continue
        context = next((c for c in eligible_clauses if quote in c), "")
        if not context or not backend_app.safe_context(context):
            continue
        start = text.index(quote)
        end = start + len(quote)
        aligned = doc.char_span(start, end, label="TASK", alignment_mode="contract")
        if not is_clean_task_span(doc, aligned):
            continue
        key = (aligned.start_char, aligned.end_char, "TASK")
        if key not in merged:
            merged[key] = {
                "start": aligned.start_char,
                "end": aligned.end_char,
                "label": "TASK",
                "text": aligned.text,
                "sublabel": "Feature or deliverable",
                "source": "spacy_patterns",
            }

    spans = sorted(merged.values(), key=lambda s: (s["start"], s["end"], SPAN_PRIORITY.get(s["label"], 9)))
    return {
        "id": item["id"],
        "category": item["category"],
        "title": item["title"],
        "url": item["url"],
        "tags": item.get("tags", []),
        "text": text,
        "spans": spans,
        "cats": {c: int(c == item["category"]) for c in CATEGORIES},
        "missing_categories": item.get("missing_categories", []),
        "annotation_source": "silver_bootstrap_rules_plus_spacy_filtered",
        "verified_gold": False,
    }


def stratified_split(records: list[dict], dev_ratio: float = 0.2, seed: int = 42) -> tuple[list[dict], list[dict]]:
    """Split records reproducibly while preserving category proportions."""
    rng = random.Random(seed)
    buckets: dict[str, list[dict]] = defaultdict(list)
    for rec in records:
        buckets[rec["category"]].append(rec)

    train, dev = [], []
    for cat in sorted(buckets):
        group = list(buckets[cat])
        rng.shuffle(group)
        dev_count = max(1, round(len(group) * dev_ratio))
        dev.extend(group[:dev_count])
        train.extend(group[dev_count:])
    rng.shuffle(train)
    rng.shuffle(dev)
    return train, dev


def build_docbin(records: list[dict], nlp) -> tuple[DocBin, Counter]:
    """Convert JSONL records into a spaCy DocBin with ents, spancat spans, and cats."""
    db = DocBin(store_user_data=True)
    counts: Counter = Counter()

    for rec in records:
        doc = nlp.make_doc(rec["text"])
        aligned_spans = []
        for sp in rec.get("spans", []):
            span = doc.char_span(sp["start"], sp["end"], label=sp["label"], alignment_mode="contract")
            if span is None or not span.text.strip():
                counts["dropped_unaligned"] += 1
                continue
            aligned_spans.append(span)
            counts[f"span:{sp['label']}"] += 1

        # Keep overlapping spans in spans["sc"] for spancat, non-overlapping in ents for ner.
        doc.spans["sc"] = aligned_spans
        prioritized = sorted(
            aligned_spans,
            key=lambda s: (-(s.end_char - s.start_char), SPAN_PRIORITY.get(s.label_, 9)),
        )
        doc.ents = filter_spans(prioritized)
        counts["ner_ents"] += len(doc.ents)
        for cat in CATEGORIES:
            doc.cats[cat] = float(rec.get("cats", {}).get(cat, int(cat == rec.get("category"))))
        doc.user_data["brief_id"] = rec["id"]
        doc.user_data["verified_gold"] = bool(rec.get("verified_gold", False))
        db.add(doc)
        counts["docs"] += 1
    return db, counts


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed-from", type=Path, help="Optional raw analyzed JSON file to generate silver JSONL first.")
    parser.add_argument("--dataset", type=Path, default=ROOT / "dataset/freelancer_training_dataset.jsonl")
    parser.add_argument("--out-dir", type=Path, default=ROOT / "dataset")
    parser.add_argument("--dev-ratio", type=float, default=0.2)
    args = parser.parse_args()

    backend_app = load_backend()

    if args.seed_from:
        raw = json.loads(args.seed_from.read_text(encoding="utf-8"))
        records = [seed_record(it, backend_app) for it in raw["items"]]
        args.dataset.parent.mkdir(parents=True, exist_ok=True)
        args.dataset.write_text(
            "\n".join(json.dumps(r, ensure_ascii=False) for r in records) + "\n",
            encoding="utf-8",
        )
    else:
        records = [
            json.loads(line)
            for line in args.dataset.read_text(encoding="utf-8").splitlines()
            if line.strip()
        ]

    train_recs, dev_recs = stratified_split(records, dev_ratio=args.dev_ratio)
    train_db, train_stats = build_docbin(train_recs, backend_app.nlp)
    dev_db, dev_stats = build_docbin(dev_recs, backend_app.nlp)

    args.out_dir.mkdir(parents=True, exist_ok=True)
    train_db.to_disk(args.out_dir / "train.spacy")
    dev_db.to_disk(args.out_dir / "dev.spacy")

    print(f"Records: {len(records)} | Train: {len(train_recs)} | Dev: {len(dev_recs)}")
    print("Train stats:", dict(sorted(train_stats.items())))
    print("Dev stats:", dict(sorted(dev_stats.items())))


if __name__ == "__main__":
    main()
