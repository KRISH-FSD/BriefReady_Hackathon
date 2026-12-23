# BriefReady development tracker

Start with [AGENTS.md](AGENTS.md) and [Architecture Two](BriefReady-Implementation-Architecture.md). This tracker records progress. Check a box only with evidence.

## Before the build

- [x] Document architecture, agent responsibilities and implementation guides.
- [ ] Team lead — record organiser dates, applicable rounds, submission format and team roles. The supplied statement gives no dates.
- [ ] Research — ask freelancers about their last ambiguous request, what they missed and how they clarified it. Record consented, anonymised findings and limitations.
- [ ] Review [design](DESIGN_SYSTEM.md) and the three proposed improvements against the event instructions.

## During the official window

1. [x] Codex — initialised React and TypeScript in frontend/ with Vite. Record the template in [disclosures](DISCLOSURES.md).
2. [ ] Agent — inspect scripts and lockfile, verify baseline and implement Architecture Two sections 6–8 with synthetic fixtures.
3. [ ] Agent — connect [analysis](AI_ENGINE.md) to the [frontend](FRONTEND.md). Demonstrate paste → review → edit → copy without a server.
4. [ ] Agent — deliver linked evidence, readiness with reasons and interactive clarification. Verify the section 3 score sequence.
5. [ ] Team — evaluate optional local saving and [backend](BACKEND.md) against measured gaps. Record decisions in [the log](DECISIONS.md).
6. [ ] Agent — run [release tests](TESTING.md) and document limitations. Team — collect feedback, fix failures and retest.
7. [ ] Team — prepare working demo, repository access, actual contributions, disclosures and stage-specific materials per section 14.

For each completed step record the owner, date, commit or evidence link and outstanding issues below.

## Build progress
User confirmed build window open. Setup 0d55b4f, analysis caccd83, review b026f20 and parser fixes fb1b3e0. Steps 2 through 5 have a working first version. Remaining work includes richer speaker and dependency handling, retaining edits across request replacement and completing release checks. Optional storage and inference deferred.

Dashboard update — delivered linked mobile source navigation, finding filters and category readiness. Browser extraction benchmark and responsive checks recorded in TESTING.md.

Phase 7 adds a standalone build guide, release journeys and split evaluation data. Live key and public hosting checks are separate from the local test run.

21 December 2026 · Codex delivered intelligence phases in 5cfa8fd, 395aba0, 7c9f579, 5dd7bb5, 640328d, 8daf8df, 365627c, cdae847 and 30ca5b9 with a follow-up for overlapping evidence and quote eligibility. See TESTING.md for outcomes. User chose local use and deferred deployment. Outstanding evaluation includes independent labels, unseen task accuracy, live Gemini if enabled and manual accessibility verification.

Codex — 21 December 2026. Task precision audit, browser rules and evaluation in 7dde5f0, 8d8f142, fa91e3e, bf9449e and aa4107d. Final validation produced 177 correct of 182 predicted tasks and 194 expected. See bench/TASK_PRECISION.md for limitations.

Codex — recall audit d3e98f4, rule changes 1d78ac5 and new evaluation 9532bac. Fresh recall 156/164 and precision 156/156. See bench/TASK_PRECISION.md.

22 December 2026 · Codex fixed responsive review layout in 048b3b4 and improved recall through 260c72e. Final set f304a9f recovered 83/84 with no extra predictions. See bench/TASK_PRECISION.md.

22 December 2026 · Codex traced missing upload and chart candidates, updated rules in 4f16203 and compared against ce81d62 using frozen 5db4319. See bench/TASK_PRECISION.md.

22 December 2026 · Codex added grounded browser questions (73a929c), optional spaCy and Gemini selection (a8deef3) and preview, selection and undo (428ac48). Gemini is disabled on this machine. No live Gemini quality measurement.

22 December 2026 - Catalogue questions and optional dynamic Gemini drafts implemented locally. Live provider evaluation remains pending configuration.

22 December 2026 - Codex integrated local spaCy with initial analysis and reanalysis. Standalone rules and optional Gemini remain separate.

22 December 2026 - AI mode, compound task improvements and reproducible hybrid comparisons implemented locally. Live Gemini evaluation remains pending credentials.

Dataset phase 1 captures the previously uncommitted local intelligence and opt-in Gemini baseline. Local-only corpus audit via python bench/corpora.py. No retraining or redistribution.

Six dataset phases delivered in five changes including the baseline. See TESTING.md for coverage limitations. Open work includes independent client annotations, formal specification handling and additional negative controls.

Compared task extraction with 8495200 using four new synthetic batches. Recovered seven diagnostic misses as suggestions. Fresh hybrid precision remains below 98%.

## 22 December 2026 — Contextual analysis

- [x] Added role and action extraction, list parsing, contextual classification, linked references and prioritised questions. Compared public descriptions with the pre-change browser snapshot. See TESTING.md for the score breakdown.
- [x] Verified the catalogue example in Chrome with local spaCy at widths of 360 and 1240 pixels. The initial five questions cover navigation, performance, handover format, form fields and product count.
- [ ] Improve coverage of existing-system work, deduplication, nested deliverables and operational dates. Retest against independently labelled requests.

## 23 December 2026 — Round 3 candidate

- [x] Checkpoint 0145434 pushed to main before the release changes. Preserved the historical 12-brief baseline and audited 56 misses. See [the audit](bench/ROUND3.md).
- [x] Codex implemented coordinated task extraction, role separation, list and heading handling, a standalone build and browser checks. [Round 3 report](ROUND3.md) includes steps for hosting and a demo.
- [ ] New blind requests remain below 95% recall. Obtain independently reviewed labels, test in a target hosting environment and complete contributor details before submission. Public hosting remains with the user.


## 23 December 2026 — Rules and grammar review

- [x] Implemented the nine-stage Rules and spaCy iteration and compared public excerpts. See bench/PIPELINE.md.
- [ ] Independently annotate more whole client briefs, verify dataset usage rights, address grouped deliverables and asset false positives, then retest on a new holdout. No claim of 95% real-world recall.


## 23 December 2026 — AI mode review

- [x] Optional Gemini hybrid review now handles quoted conflict pairs with preview, deliberate selection and undo. Private backend configuration and local fallback verified.
- [ ] Test a permitted anonymised sample with live Gemini and compare accepted results, cost and latency before reporting provider gains.


## Recognition across sections and inline evidence

- [x] Reviewed the reported landing-page request and implemented objective, qualification, constraint and inline evidence handling. See [recognition results](bench/RECOGNITION.md).
- [ ] Validate broader goal wording, duplicate checklist entries and missed tasks on independently labeled client briefs.
