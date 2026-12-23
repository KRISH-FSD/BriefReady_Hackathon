# Decision log

Working defaults from Architecture Two. These are planning decisions, not implementation results.

| ID | Decision | Reason | Revisit when |
|---|---|---|---|
| D01 | User scaffolds Vite React TypeScript | Existing division of work | User delegates setup |
| D02 | Browser rules and manual review first | Core workflow needs no service | Benchmarks show meaningful benefit from model assistance |
| D03 | Temporary memory by default | Minimise retention | Users need to resume after client replies |
| D04 | Equal applicable categories plus blockers | Explainable score | User testing reveals misleading results |

Append significant changes with date, owner, alternatives, rationale, affected documents and evidence. Reference superseded IDs. Update the relevant architecture contract and tests in the same change. Routine styling and refactors need no decision entry.

D05 — Adopted Python FastAPI as the optional local service in place of the proposed TypeScript endpoint to use spaCy token matching. Added a same-origin engine selector on POST /api/analyse. The default patterns option uses blank English tokenisation and Matcher. The ollama option includes local Llama 3.2 3B with structured output. Neither can add tasks without explicit review.

D06 — Stage the intelligence upgrade behind existing browser contracts. Keep the 10,000-unit limit, six readiness categories and optional budget. Use the 41 Claude plan cases as a separate suite.

D07 — constrain provider output to exact quote candidates. Derive IDs and eligibility locally and require reviewer confirmation. Disable cloud by default.

D08 — Keep additional project questions optional and link ambiguous references to evidence instead of accepting inferred scope. Require clarification of mixed Tamil and English clauses until semantic coverage is measured.

D09 — Score the unchanged browser checklist and require both precision and recall. The original seven cases became regression data at diagnosis. Freeze the rules before writing a new evaluation set. Keep the core independent of paid inference.

22 December 2026 - Keep immediate browser suggestions and make dynamic Gemini drafting an explicit action in Questions. A reviewer can accept one additional unresolved topic per review. This limits cloud disclosure and keeps inferred work out of scope.

22 December 2026 - Enable local grammar checks on the configured loopback companion with a visible opt-out. Return browser results immediately and cancel the supplemental check after five seconds or a review change.

22 December 2026 - Gate every Gemini control on session AI mode and each outbound request on separate explicit approval. Combine tasks, ambiguities and question drafts in a single provider call for initial review. Keep local extraction usable on provider failure.

Use curated ARTA language for clarification only. Keep PURE as an external diagnostic and UD as a parser reference. Do not train on unlabeled task examples or infer absence of ambiguity from missing annotations. All local candidates remain subject to evidence checks and user confirmation.

## 22 December 2026 — Role and requirement extraction

Keep first-pass analysis deterministic and standalone. Use explicit subjects, actions, list headings, modality and linked evidence when refining scope and questions. Preserve choice points for review. Score the automatic checklist separately from optional candidates. Public briefs serve as manual evaluation data only. Do not use posting IDs, memorised prompts or site-specific results in application logic.

## 23 December 2026 — Shared evidence and static release

Retain original UTF-16 spans in the existing evidence array when a list shares an object or a subject. Distinguish tasks by related role and object when consolidating. Keep first-run and diagnostic replay results separate. Add a dedicated static build with relative asset paths and no network API capability. This release does not introduce a server, persistence, new model, public deployment or new runtime dependency.


## 23 December 2026 — Rules and grammar review

Use reviewed vocabulary and bounded grammar patterns without retraining. DS1 evaluation exports repeat the same inputs and PURE overlaps ARTA. Treat these as diagnostics. Count suggestions separately from automatic tasks and freeze public excerpt labels before scoring. Do not infer clinical, commercial or product scope from dataset vocabulary.


## 23 December 2026 — AI mode review

Extend the existing single combined Gemini review. Keep question and phrase reviews separately consented and hide all three outside AI mode. Use IDs for conflict suggestions so the model cannot supply replacement facts. Keep the existing model default and the deterministic score. Use the ignored backend settings file with a three-name allowlist and no shell expansion.


## Recognition across sections and inline evidence

Separate goals and quality signals from structural task extraction, retain candidate qualifications as context and use inline keyboard-accessible source controls. Preserve original text even when a quote exceeds a line. Public goal coverage and checklist performance are reported separately.

Use JSON Schema for Gemini because the older schema adapter serialized unsupported additional_properties fields. The provider also rejected the earlier eight-second deadline.
