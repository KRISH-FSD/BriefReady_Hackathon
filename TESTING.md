# Verification record

Use [Architecture Two section 13](BriefReady-Implementation-Architecture.md#13-release-tests) for the exact T01–T16 scenarios. The table tracks full release coverage. See the partial checks below.

| Area | Checks | Status |
|---|---|---|
| Paste, evidence, scope and copy | T01–T07 | Pending |
| Answers, readiness, history and stale results | T08–T11 | Pending |
| Privacy and inert rendering | T12 | Pending |
| Saved drafts and provider recovery | T13–T14 | Conditional on adoption |
| Bounds, unfamiliar language and accessibility | T15–T16 | Pending |

For the worked example verify one task, four questions, no payments task and 50% → 50% → 67% → 50% after review, page names, year and undo.

Use actual scaffold scripts for type checks, lint, tests and production build. Exercise desktop and mobile journeys against a production build. Record blockers explicitly. For optional features record why a check was inapplicable.

| Date and commit | Environment | Check or command | Expected and actual | Result and evidence | Follow-up |
|---|---|---|---|---|---|

Record anonymised user feedback separately from automated results. Include observed task difficulty, changes and retest outcome.

## Build fb1b3e0
Five Node tests passed for readiness transitions, bakery exclusions and dates, Unicode offsets, vague requests and conflicting scope. ESLint and TypeScript plus Vite production build passed. Vite warned about Lucide client directives.

Playwright with Chrome at 1536 x 1024 and 360 x 800 passed the website sample, four questions, answer entry, undo, edited brief copy and one-task checklist copy. No console errors on rerun. Browser plugin unavailable. Compared rendered entry with concept for headline, editor size, palette, icons, spacing and sample controls. Increased desktop scale and fixed a favicon 404. Visible entry copy matches. Mobile stacks source above findings. Other browsers, screen readers and full regression matrix remain unverified.

## Local analysis run
Baseline 96c00b3 used node bench/baseline.mjs on twelve synthetic examples. Exact task quotes missed six of eight expected examples and produced one extra task. After 98730c8 browser rules missed six with zero extras. The optional phrase check surfaced all six as candidates. These are development fixtures, not an independent measure of accuracy. No comparative model ranking or user correction times measured.

Five frontend tests, ESLint, build and three pytest checks passed. Chrome 1280 and 360 wide confirmed that CSV exports only entered the checklist after confirmation and disappeared on undo. Live Ollama returned the rescheduling request and excluded refunds after CPU preload. Default cold starts exceeded 15 seconds.

Browser accuracy update — eight domain tests, lint and production build passed. On the twelve development fixtures in bench/requests.json, node bench/baseline.mjs reported six misses before and zero after, with zero extras. These cases guided rule tuning and are not an independent evaluation.

Dashboard pass — Playwright Chrome at widths 1487, 640 and 360 verified filters, keyboard expansion, client answers, readiness and undo, bidirectional quote focus and checklist copying. Dark mode and a 9,500-character token fit the viewport. Native browser zoom and screen readers remain unverified.

Answer regression — from frontend run npm run build then node --test tests/review.browser.mjs with Chrome installed. Chrome passed Mobile app → Missing → Materials at 1120 and 360 pixels. Manual automation additionally covered 768 and 1280, last-answer focus, Questions and Brief in dark mode at 320, 640 and 1024. Physical mobile keyboards, screen readers and native zoom remain unverified.

Run node bench/intelligence.mjs --strict at the root for the 41 plan checks. After building in frontend run node --test tests/review.browser.mjs with Chrome installed. The second journey exercises keyboard submission, the readiness sequence, clipboard, no POST and input boundaries. bench/evaluation.jsonl contains 23 development examples and 7 held out. Tasks are explicit checklist phrases. Ambiguous marks requests needing clarification on stated intent. Gap labels cover absent inputs (I), responsibility (R), deadline (D) and acceptance (A).

Run node bench/evaluate.mjs to report exact checklist phrase precision and recall, four-category missing recall, message-level ambiguity F1, valid UTF-16 quote percentage and median rule time in milliseconds. Do not interpret these as all-finding accuracy or a live model evaluation.

## Phase 8 rules evaluation

The first frozen run used 23 synthetic development requests and seven reserved requests. Development task precision was 27/28, task recall 27/27 and ambiguity F1 90.9%. On the reserved split precision was 8/11, recall 8/9, ambiguity F1 100% and missing recall 22/22. All 77 evidence spans matched. The holdout misses the 95% precision and 90% recall targets. Samples and labels were authored by the same coding assistant. Use a fresh independently labelled set before making accuracy claims. Median rule time was below one millisecond on both splits, excluding UI, network and optional services.

After the development overlap fix, all 27 expected tasks matched with zero extras in the development split. The reserved results stayed unchanged. All 76 remaining spans matched. Final release checks passed npm test (18), lint, TypeScript, Vite build, three Chrome journeys, six backend tests, pip check, 12 baseline cases and all 41 plan cases. A live local parser returned custom invoicing for explicit review and omitted excluded payments. Gemini used mocks only. Vite reported lucide-react directive warnings and FastAPI emitted an OpenTelemetry deprecation warning.

Task precision audit — node bench/tasks.mjs --errors scores the actual browser checklist. An exact case-insensitive phrase consumes one gold task. Count partial matches as both extra and missed. Report whole-request exact matches, false tasks on empty-scope requests, recall and evidence validity separately. --strict requires at least 95% precision, 90% recall and zero empty-scope leaks per split. Original cases are regression data after diagnosis. The 60 new development examples are for tuning. Write a separate fresh suite after freezing the rule changes and run with --fresh.

Baseline 07ccb09 on the 60 development requests produced 61 correct, 45 extra and 33 missed tasks, including false work on 4 of 7 empty requests. The original seven reserved requests produced 8 correct, 3 extra and 1 missed task. O26 clipped booking calendar. O27 promoted both site and blog from project history. Additional failure families include assets supplied by others, destination nouns, URL text, background narration and incomplete compound names.

Initial run on the 80 frozen cases in fa91e3e. Original 07ccb09 yielded 104 correct, 56 extra, 61 missed. Engine 8d8f142 yielded 150 correct, 8 extra, 15 missed. This was 94.94% precision and 90.91% recall. Compound names, prototype boundaries and destination nouns informed a subsequent change, so this split is now regression data.

Once the next 80 validation examples are committed, run node bench/tasks.mjs --fresh --validation --errors --strict for all four sets. Use the validation split only after freezing the engine. These fixtures measure checklist items, independently of optional provider suggestions.

See [browser task precision](bench/TASK_PRECISION.md) for comparisons, split history, remaining errors and reproduction commands. Final checks passed 24 domain tests, 3 Chrome journeys, 6 backend tests, 41 intelligence cases, 12 baseline cases, ESLint, TypeScript and the production build. Vite reported third-party module directive warnings and pytest reported the existing dependency warning.

Recall audit of c69d1ae. Baseline 177/194 tasks recovered and 177/182 predictions correct. Five clipped phrases (V015, V031, V033, V045, V080), five absent nouns or features (V003, V013, V017, V018, V030), two plural quantities (V018, V065), one catalog spelling (V035), one overly broad revision conflict (V002) and three suppressed tasks due to wish list being treated as a hedge (V079). Strict scoring now requires at least 95% recall, the original unrounded precision 177/182 and no empty-scope leaks per split. --recall adds a 60-message holdout once committed.

Recall release passed 27 domain tests, 3 Chrome journeys, 6 backend tests, 41 plan cases, lint, type checking and build. Run node bench/tasks.mjs --fresh --validation --recall --strict for all 310 messages. See bench/TASK_PRECISION.md for methodology and remaining misses.

Recall audit at 320f69c. Six missing phrase families were notifications panels, RSVP forms, price lists, donation links, RSS feeds and progress tracking. R021 treated a polite request containing also as an inquiry. R017 conflated guest checkout with collecting online payments. Strict task checks now require 98% recall and 100% precision on each split. The complex split is reserved for new messages.

First complex run f177d0e recovered 172 of 175 tasks, with one extra from an agency assignment. Three unsupported phrase families and supplier handling were subsequently revised. Treat the first complex split as regression data.

5629248 on e712854 recovered 129/130 tasks with one extra (logo in an agency update) and one miss (ticket routing). This failed the no-extra requirement. The set is now regression data.

Release checks passed 32 domain tests, 4 Chrome journeys, 6 backend tests, 41 plan cases, lint, type checking and build. Long source and findings were checked at 320, 390, 760, 761, 820, 1120 and 1806 pixels. Native zoom and physical mobile devices remain unverified.

H005 trace at ce81d62. The clause and request role were correct. The candidate matcher returned only activity feed, whereas replacing assignment with document preserved both requested features. The fault was a missing object family before uploads. F073 also missed a qualified chart phrase and treated a requested dashboard view as an existing destination. Require exact precision and recall on each suite with --strict.

All nine sets matched in the typed-transfer release. The full check also passed 34 frontend tests, 4 browser journeys, 6 backend tests, 41 intelligence cases, type checking, lint and build.

Run node bench/questions.mjs for 20 synthetic contextual checks. Each checks one topic, both wording options, required and excluded terms, and where labelled an already answered decision. Counts reflect template assertions only. The initial 18 passes exposed missing design-format clarification after unrelated context and one two-sentence date prompt. Cloud selection uses mocks.

After the two fixes, all 20 question checks, 39 frontend tests, five Chrome tests, seven backend tests and 450 checklist requests passed alongside lint and build. Five additional mobile flows on the running service checked project wording, apply and undo with zero POST requests.

22 December 2026 - Verify the catalogue typo case preserves the page cap and excludes payments without a website conflict. Check Gemini preview, explicit send, draft selection, new Missing detail and undo using mocked responses. Passed 44 frontend tests, six Chrome tests, eight backend tests, 20 contextual checks and 450 checklist cases. Six mobile journeys with Gemini disabled produced no POST requests.

22 December 2026 - Seven Chrome tests passed including initial patterns routing, opt-out, failure, evidence filtering, confirmation and undo. Live English spaCy checked clinic, school, warehouse, catalogue and membership examples on desktop and mobile with Gemini disabled. Only synthetic data should be used for regression fixtures.

## Local hybrid task comparison and AI mode · 22 December 2026

Run `node bench/hybrid.mjs final --errors` against the local English spaCy companion. Run one split per minute. The service throttled consecutive runs during testing. Only complete runs after cooldown are reported. Match exact task phrases ignoring case, once per expected item. The second score counts every eligible suggestion before human review. A missed qualifier can count as both a miss and an extra.

The previous 30 and development 20 examples informed extraction changes. The split called heldOut was initially unseen (51 correct, 7 extra, 6 missed with suggestions), then used to improve modifiers and metadata filtering. Its retest reached 57/57. These three splits are development evidence.

The separate final 20 synthetic requests were labelled before running either version and left unchanged. Compared the prior task and provider modules at 0a95135 and current modules with identical local parser responses and other working-tree code. Counts are correct, extra, missed.
- Checklist before 29, 17, 31. After 49, 3, 11.
- Including suggestions before 37, 18, 23. After 57, 3, 3. Precision and recall both 95%. Exact requests 17/20. Remaining errors involve warranty registration, order history page and editable files.
- Labels are self-authored, English and small-sample. These figures do not measure Gemini, question quality or production accuracy.

Passed 450 existing checklist examples, 41 intelligence cases, 20 contextual checks, 44 frontend tests, 9 backend tests, 8 Chrome tests, lint and build. Manual scripted Chrome checks at 360 and 1280 CSS pixels verified the disabled AI button and the page limit for the catalogue request with only local patterns POSTs. Provider mocks verify consent, one combined request, rejection of unsupported suggestions and undo. No live Gemini call.

## Dataset integration evaluation

Run from the repository root with the backend interpreter and Node 24. Extract the ARTA, UD English EWT and PURE archives under DATASETS with their original directory names. Run bench/corpora.py for the audit, bench/dictionary.py to regenerate the reviewed vocabulary, bench/attachment.py for a grammar diagnostic, bench/external.py for annotation coverage and bench/compare.py for the paired local benchmark. The last requires Git history including 2c62ee2. It replays synthetic requests through each revision's in-process patterns endpoint and browser validators. No Gemini calls. Counts below are true positives, false positives and false negatives for case-insensitive exact task spans. Suggestions count as predictions only in the hybrid rows.

| Sample | Before | After |
|---|---|---|
| Seen 20 checklist | 49,3,11 | 52,0,8 |
| Seen 20 hybrid | 57,3,3 | 60,0,0 |
| Fresh 20 checklist | 41,3,20 | 44,0,17 |
| Fresh 20 hybrid | 47,9,14 | 54,2,7 |

The fresh sample was labelled before execution, with new wording but concepts overlapping development. No independent annotation or production distribution. Hybrid F1 rose from 80.34% to 92.31%. The 100% seen result and 88.52% fresh recall suggest vocabulary and pattern dependence. No model fitting was performed. Remaining errors include coordinated nouns, ownership of supplied data and sponsor pack. The 98% target remains open.

ARTA DS1/2 provided candidate language and DS3/4 were excluded from vocabulary generation. Case and whitespace deduplication retained 3976 rows. Compare the new narrow pattern detector alone against any annotation across four broad columns CDEF (DS4 JFHI). DS3+4 yielded 4 true positives, 2 false positives, 201 misses. This proxy tests coverage across different concepts and cannot establish end-to-end ambiguity F1. Do not treat unused words as safe. UD object label and head matches with gold tokens were 216/251 train, 194/227 dev, 205/227 test. PURE had 998 distinct texts among 1004 tagged entries. Browser rules returned tasks on 30 texts, no invalid evidence offsets. Zero exact matches on five manually selected capability spans from the first five distinct requirements. Small diagnostic only. Formal specifications need separate evaluation and adaptation.

46 frontend tests, 10 backend tests, 8 Chrome journeys, lint and production build passed. The static benchmark contains 450 regression requests. No claim of model generalization.

Run backend/.venv/Scripts/python.exe bench/compare.py --generalization to compare with 8495200. This mode replays previous, diagnostic, development, transfer, blind and final sets. Only final (unseen-check.json) remained untouched after first evaluation. The other three new sets informed refinements. Their first hybrid TP/FP/FN counts were 77/5/3, 85/2/4 and 85/3/2. The seven original misses became review candidates (54/2/7 to 61/0/0). On the last 24 synthetic briefs, checklist 67/5/22 to 69/2/20, checklist plus suggestions 74/10/15 to 88/2/1. Exact task spans. Calendar lost its modifier and a supplier schedule was misattributed. These similar English templates do not establish production generalization. No live Gemini or retraining. 12 backend tests, 46 frontend tests, 8 browser journeys, lint and build passed.

## Public brief review, 22 December 2026

Compared the local pre-change source snapshot (including earlier uncommitted edits) with the revised browser analysis on the same public client descriptions. Omitted bids, job metadata outside the descriptions and skills tags. No raw requests are stored here. Pages may change. Use the description as plain text, run Analyse, review the automatic checklist before accepting suggestions and inspect the first five distinct copied questions. The task reference was hand-labelled before inspecting predictions on each batch. One qualitative reviewer scored the results. These numbers do not measure Gemini or optional spaCy suggestions.

Count each explicitly requested capability once. A checklist line can match at most one reference capability, even if it contains multiple actions. Duplicate or unsupported tasks count against precision. Group fields of the same display together. Exclude supplied materials, quality constraints and undecided alternatives. Score a question if it asks for a distinct, relevant, actionable answer missing from the request. Reject generic scope restatements, assumptions, repetitions and questions about already agreed features. This measures usefulness, without testing exact wording or client satisfaction.

| Public description | Expected | Matches / predicted before | Matches / predicted after | Useful before / 5 | Useful after / 5 |
|---|---:|---:|---:|---:|---:|
| [Online school](https://www.freelancer.com/projects/mongodb/complete-react-online-school-platform) | 11 | 2/2 | 3/3 | 3 | 3 |
| [Restaurant ordering](https://www.fr.freelancer.com/projects/web-development/fine-dining-ordering-website) | 14 | 0/0 | 9/10 | 1 | 4 |
| [Sales workbook](https://www.freelancer.com/projects/data-analysis/Sales-Report-Excel-Automation) | 3 | 0/0 | 3/3 | 3 | 4 |
| [Photography site](https://www.freelancer.com/projects/web-design/elegant-photography-portfolio-website-40738918) | 10 | 4/5 | 5/5 | 1 | 4 |
| [Store update](https://www.freelancer.com/projects/seo-writing/shopify-product-payment-setup) | 7 | 0/0 | 2/2 | 1 | 2 |
| [Expenses app](https://www.freelancer.com/projects/android-app-development/Android-Personal-Expense-Tracking-App) | 13 | 0/0 | 6/6 | 1 | 0 |
| [Property search](https://www.freelancer.com/projects/web-development/homes-for-sale-listings-website-40862809) | 9 | 1/1 | 4/4 | 1 | 5 |
| [Event design](https://www.freelancer.com/projects/poster-design/event-flyer-poster-design) | 3 | 1/1 | 1/1 | 4 | 5 |
| [Nonprofit](https://www.freelancer.com/projects/cms/non-profit-website-volunteers-donations) | 10 | 1/2 | 3/6 | 0 | 2 |
| [Gym](https://www.freelancer.com/projects/web-development/custom-upgrades-for-gym-software) | 12 | 1/2 | 4/5 | 1 | 1 |
| [Inventory](https://www.freelancer.com/projects/visual-basic/excel-consultant-for-inventory) | 5 | 0/0 | 2/2 | 0 | 1 |
| [Logo and card](https://www.freelancer.com/projects/vector-design/classic-logo-card-design) | 5 | 2/3 | 4/5 | 0 | 2 |
| All 12 | 102 | 12/16 | 46/52 | 16/60 | 33/60 |

Pooled task precision rose from 75.0% to 88.5% and recall from 11.8% to 45.1%. The final replay includes examples used during development. Before follow-up fixes, the last four unseen descriptions scored 4/7 to 11/17 matches per prediction, 4/32 to 11/32 recall and 1/20 to 5/20 useful questions. Subsequent fixes to field lists and section headings changed that group to 13/18, 13/32 and 6/20. It is no longer a holdout. Existing platform references, grouped work, duplicate deliverables and relative dates remain unreliable. The inventory return interval still triggers a delivery question. Coverage on controlled fixtures does not predict performance on public requests.

Separately the supplied B2B catalogue scenario matched 1/1 then 14/14 predictions against 14 labelled capabilities, with 1/5 then 5/5 useful questions. Count website, catalogue, browsing, form request, contact integration, service highlights, category access, product information display, email delivery, dashboard storage, management, creation, stock changes and case studies separately. This scenario guided development.

Checks passed for 64 frontend tests, 8 Chrome journeys, type checking, lint, production build, 450 existing task requests, 41 intelligence cases and 20 context cases. Two additional Chrome runs against the loopback spaCy service verified the B2B checklist count, questions, exclusions, request destination and horizontal fit. No live Gemini test.

## 23 December 2026 — Round 3 release checks

Browser-only capability replay compared with 0145434. [Detailed scores and 56 missed tasks](bench/ROUND3.md). Node 24 lint, TypeScript checks, both production builds, 75 frontend tests, 450 exact regression cases, 41 intelligence checks, 20 context checks and 8 standard Chrome journeys passed. Use `npm run build:static` then `npm run test:static` from frontend for a separate Chrome check of a production subpath, keyboard activation, copy, storage, no API access and reload. Build logged lucide-react module directive warnings. No live Gemini request or public deployment.

Replayed the 33 public requests and supplied catalogue example in the standalone browser build. Each request used one of five viewport widths. Review, questions and brief fit the tested widths with matching task counts, no console or page errors and no unexpected network requests. The separate synthetic static test covers copy. This does not establish accessibility conformance, latency on other hardware or real-user satisfaction.


## 23 December 2026 — Rules and grammar review

See bench/PIPELINE.md for separate automatic and assisted metrics. Run bench/audit_sources.py, bench/attachment.py, bench/external.py and bench/public-metrics.py with the backend Python interpreter from the repository root. Run bench/local_browser.py after the normal production build. The public summary aggregates manual judgements and cannot recreate the original texts from hashes.


## 23 December 2026 — AI mode review

Passed 84 frontend tests, 15 API tests, lint, both production builds, eight standard browser tests, one static browser journey, 41 intelligence and 20 question checks. The loopback spaCy flow passed at widths 390 and 1300. A separate local Chrome smoke check at both widths used the real frontend, parser, API and SDK with the provider transport simulated. It verified preview, single send, conflict selection, checklist removal and undo. Dependency warnings remain. No live key, provider accuracy, latency or billing verification.


## Recognition across sections and inline evidence

See [the recognition audit](bench/RECOGNITION.md) for results. The new intent and backend tests exercise section changes, multiple findings, uncertain goals, form fragments, isolated modifiers and simulated Gemini proposals. The Chrome review suite also verifies wrapping and keyboard return to evidence.

Verify safe Gemini error mapping and simulated quota feedback in the AI mode browser test. Live checks require consent and synthetic text.
