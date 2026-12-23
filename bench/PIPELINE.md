# Rules and spaCy evaluation, 23 December 2026

## Baseline and method

Compared a snapshot of the working tree taken before this iteration (including existing uncommitted Round 3 work) with the updated browser analyzer and local FastAPI parser. The controlled comparison uses case-insensitive exact quote matching with one prediction per gold label. Run the backend Python interpreter from the repository root with bench/compare.py . --generalization. Only the automatic path creates checklist entries. The assisted metric includes all eligible suggestions before human review. A user's final acceptance rate is unknown.

| Existing set | Automatic TP, FP, FN before | After | Assisted TP, FP, FN both |
|---|---|---|---|
| Previous | 52, 0, 8 | 52, 0, 8 | 60, 0, 0 |
| Diagnostic | 44, 0, 17 | 55, 0, 6 | 61, 0, 0 |
| Development | 52, 0, 28 | 77, 0, 3 | 80, 0, 0 |
| Transfer | 64, 0, 25 | 84, 0, 5 | 89, 0, 0 |
| Previously blind | 64, 2, 23 | 83, 2, 4 | 86, 2, 1 |
| Final | 69, 2, 20 | 86, 2, 3 | 88, 2, 1 |

## Public request excerpts

The source URLs, UTF-8 excerpt hashes, zero-based half-open Python character ranges for target anchors and per-request counts are in public-audit.json. The offsets identify task concepts in the evaluated excerpts and are separate from UI evidence offsets. Each count pair gives matched then predicted. The Python summary aggregates judgements only. Source pages may change. Raw excerpts and marketplace bids are excluded from the repository. This is a manual single-reviewer capability assessment, with no independent verification.

Client descriptions were extracted from public search results, omitting marketplace metadata and bids. Some snippets were joined without ellipses. Target anchors were set before running each comparison. Credit one capability per prediction, accepting equivalent subjects or grouped clauses that contain the action. Duplicate outputs, supplied assets and unsupported details receive no extra credit. Example decisions include counting each requested stationery item separately, counting a menu and its final print PDF once, and treating a stand-alone login label as insufficient for account registration. A correctly identified task can still carry excess context.

| Group | Path | Before TP / predictions / targets | After | Precision before → after | Recall before → after |
|---|---|---|---|---|---|
| Nine development requests | Automatic | 12 / 13 / 58 | 20 / 22 / 58 | 92.3% → 90.9% | 20.7% → 34.5% |
| Same nine | With proposals | 13 / 14 / 58 | 21 / 23 / 58 | 92.9% → 91.3% | 22.4% → 36.2% |
| Seven held requests | Automatic | 26 / 32 / 53 | 26 / 32 / 53 | 81.25% unchanged | 49.1% unchanged |
| Same seven | With proposals | 27 / 37 / 53 | 27 / 37 / 53 | 73.0% unchanged | 50.9% unchanged |

The first nine prompted changes to conversational list handling. The seven later requests were reserved for comparison. A subsequent synthetic smoke test prompted a role validation fix and replaying all 16 yielded identical predictions to the prior pass. These sets are now known. Next evaluate grouped obligations, qualification and asset context on a new independently labelled batch. Do not claim 95% real-world recall or model generalization.

## Corpus diagnostics

- The six top-level DS1 evaluation exports align 985/985 with DS1. The 11 remaining comparison reports are reference material. DS3 overlaps earlier sheets by 674 unique normalized texts and DS4 by 58. PURE overlaps by 784. Only the reviewed dictionary and DS1/DS2 selections contribute terms. There are 44 distinct generated terms across eight groups. No retraining.
- Against broad ARTA columns the narrow quality matcher went from 14 TP, 2 FP, 1258 FN to 13 TP, 6 FP, 1259 FN. This diagnostic worsened. Missing annotation categories and differing definitions prevent treating this as end-to-end ambiguity accuracy. Measure quantity, comparison and quality separately with client-specific labels before expanding the vocabulary again.
- PURE yielded checklist entries for 45 of 998 distinct texts, zero bad primary offsets and zero exact matches on the five original probe spans. This is sparse evidence of transfer.
- Full UD test with supplied token boundaries scored matching relation and head for 1014/1153 objects, 437/861 conjuncts, 719/975 compounds and 90/108 passive subjects. Counts reflect annotation differences as well as parser errors.

## Checks

83 frontend and 13 backend tests passed. All 450 task regressions, 41 intelligence cases and 20 question scenarios passed. Lint, type checking, production and static builds, eight browser journeys, a nested static deployment test and two real parser browser widths passed. Warnings included dependency deprecation and bundler directives. No live Gemini, local LLM, public hosting, independent question-quality rating or broad accessibility audit.
