# Submission disclosure record

Keep entries accurate for the applicable event stage. Replace pending details with verified information before submission.

| Item | Use and scope | Evidence or next action |
|---|---|---|
| OpenAI Codex assistance | Planning, problem analysis, architecture, agent instructions and supporting guides | Review generated documents and record later code assistance separately |
| Frontend template | Custom React and Vite setup by Codex | Record actual tool, version, licence and generated baseline |
| Libraries, datasets and external services | See frontend/package-lock.json for pinned versions | Record names, versions, licences, purpose and data shared |
| AI used by the product | No provider selected in the plan | If adopted record provider, model, processing location and limitations |

## Individual contributions

Record each participant’s actual role, work, dates and supporting commits or demonstrations. Distinguish generated material from team decisions, modifications and testing. Never include keys or private client text.

## Implementation disclosure
Codex generated the application, rule engine, tests and styling with an ImageGen layout concept. Custom setup uses React, TypeScript, Vite, Lucide icons and locally bundled Inter. Development uses npm, ESLint, Prettier, Node test runner and Playwright. See frontend/package-lock.json for dependency versions. Synthetic examples only. No external inference service.

Codex implemented local analysis and integration tests with Python, FastAPI, Pydantic, Uvicorn, spaCy Matcher, HTTPX and pytest. Versions are in backend/requirements.txt. Optional Ollama uses locally installed Meta Llama 3.2 3B. The twelve synthetic evaluation cases are in bench/requests.json.

Codex expanded English extraction rules and regression tests using the synthetic requests and additional scope and date cases.

Codex implemented the review dashboard and exercised Chrome through Playwright. ImageGen provided a design concept. Live counts and statuses derive from project data.

Codex diagnosed the answer navigation jump and implemented the in-place dialog, focus handling and Playwright regression check.

Claude supplied the intelligence plan and its 41 synthetic test vectors. Codex implemented the evaluation harness and staged changes to analysis and review.

Added spaCy en_core_web_sm 3.8.0 English parser (Explosion, MIT) for local grammar suggestions.

Optional Gemini developer API via google-genai 2.33.0 with a server-side key and explicit one-request consent. Mocked provider tests use synthetic data.

Codex prepared 30 synthetic English evaluation requests, manual expected labels and additional browser scenarios. These are examples for regression testing, without real client messages or independent human annotation.

Codex added cross-sentence review links, shared English guard phrases, optional decision prompts, risk explanations and synthetic negative cases for mixed-language input.

Codex added local reply matching, a milestone view, automated evaluation and a mobile browser journey with simulated Gemini availability and timeout. No live client data or model credentials used.

Codex addressed an overlapping feature from the development split and added checks for manual evidence eligibility.

Codex wrote the synthetic task precision requests and explicit task labels. No private conversations or paid model calls were used. These labels have no independent human review.

Codex implemented task phrase selection and context checks with synthetic regression examples and a local Node benchmark.

The separate 80-request evaluation was written after freezing 8d8f142. Codex authored both the synthetic conversations and their labels before running either engine on them. The cases include projects beyond the current vocabulary. They cannot establish accuracy on unseen customer traffic.

Codex wrote 80 further synthetic validation messages and their labels after freezing bf9449e. These were committed before scoring. They test task extraction on freelancer scenarios in English. Results do not cover live customer traffic, independent annotation, multilingual quality or AI suggestions.

Codex prepared a Git-based comparison runner and documented the original and upgraded results using the same scoring criteria.

Codex analysed the 17 missed task phrases and raised the benchmark thresholds before changing the extractor.

Codex extended compound phrase matching, compatibility checks and test cases using the prior validation errors as development data.

Codex authored and labelled the 60 synthetic English requests in task-recall.jsonl after freezing 1d78ac5 and before evaluating either version. No independent human annotation or real client data.

Codex traced eight missing tasks through the browser rules and strengthened the benchmark thresholds.

Codex expanded phrase recognition and tested polite requests, payment exclusions and conditional work.

Codex fixed the long review layout and added Chrome checks at 320, 390, 760, 761, 820, 1120 and 1806 CSS pixels.

Codex authored the 50 complex English messages and expected task phrases after freezing f177d0e, before scoring. The synthetic sample includes speaker changes, budget and deadline context, linked deliverables, exclusions and tentative scope.

Codex added supplier safeguards, format and workflow detection. The 30 final synthetic messages were authored and labelled by Codex after freezing 5629248 and committed before scoring. These examples have no independent annotation.

After 260c72e, Codex prepared 20 further synthetic English messages with expected tasks, including unfamiliar supplier actions. Labels were committed before scoring.

Codex traced H005 with a one-word substitution and added an exact task benchmark gate.

Codex extended transfer and chart matching and tested negative, conditional and supplier contexts.

Codex authored 40 synthetic client messages and expected tasks after freezing 4f16203 and before scoring. The suite targets typed transfers, chart placement, actor changes and plausible context. No independent annotation.

Codex added contextual clarification wording and tests with synthetic requests.

Codex implemented the spaCy and Gemini question selection endpoint. Tests use mocked Gemini results, malformed choices and timeout simulation.

Codex added browser comparison, explicit Gemini preview and reviewer selection. The new browser test intercepts cloud requests and uses synthetic responses.

Codex authored the question scenario labels and corrected two failures in the browser generation. These tests do not measure human preference or live Gemini performance.

22 December 2026 - Codex implemented catalogue clarification rules, dynamic Gemini question drafting, validation and review controls. Checked the model listing in Google documentation. Used simulated Gemini responses for tests. No live model evaluation.

22 December 2026 - Codex integrated and tested same-device spaCy suggestions in initial review. Tested the English parser in Chrome with Gemini disabled and no local LLM.

22 December 2026 - Codex implemented compound task extraction, candidate filtering, opt-in AI mode and synthetic task comparisons. Tested real loopback spaCy and mocked Google responses. No live Gemini request or evaluation.

Codex implemented offline corpus audits, selected narrow patterns, updated object extraction and generated synthetic comparison requests with expected task spans. Resources supplied locally by the user include ARTA (Zenodo 4266727), Universal Dependencies English EWT (CC BY-SA 4.0), and PURE (Zenodo 7118517). Workbooks and corpora remain local. Check original permissions before redistributing any corpus. No model training, provider evaluation or external upload of client requests.

Codex traced spaCy parse errors and ownership mistakes, revised structural rules and authored four additional synthetic batches and expected spans. No independent labels or model training.

## 22 December 2026 — Brief analysis and evaluation

Codex assisted with browser rule design, TypeScript implementation, synthetic regressions, local Chrome and spaCy checks and manual task and question scoring. Public Freelancer project descriptions were retrieved via web search for local evaluation. TESTING.md links the sampled comparison. The supplied private request was processed locally. No provider model was trained or invoked for analysis, and no client message was sent.

## 23 December 2026 — Round 3 preparation

Codex assisted with the original-miss review, browser domain logic, tests, release packaging and documentation. Public Freelancer descriptions were retrieved through web search for manual capability scoring and local browser testing. The [audit](bench/ROUND3.md) links the cases. These are public examples, with no implied contact with the posters. The descriptions were not added to application logic or the deployment package. Scores were assessed by Codex and lack independent human verification. No Gemini invocation, local model training, outbound client message or public deployment was performed.


## 23 December 2026 — Rules and grammar review

Codex inspected local ARTA, DS1 evaluation, PURE and UD English EWT data, implemented TypeScript and Python changes, wrote tests and manually scored public request excerpts from Freelancer and PeoplePerHour. Source links and fingerprints are in bench/public-audit.json. No private requests, external inference or new training data were uploaded. Data redistribution rights for local spreadsheets and XML remain unverified. UD English EWT carries CC BY-SA 4.0 in its local licence. Do not redistribute raw corpora with the app.


## 23 December 2026 — AI mode review

Codex implemented the private settings loader, Gemini context and conflict extension, review controls, tests and guides. Consulted the Google model catalogue and structured-output documentation. Tested the installed Google Gen AI SDK with simulated HTTP responses and synthetic input. No live Google inference or accuracy measurement.


## Recognition across sections and inline evidence

Codex adapted the existing pending changes, implemented contextual evidence, source navigation, parser and Gemini review updates, and tested them locally. The public request audit used Freelancer excerpts from web search. See bench/RECOGNITION.md for links and method. No client text was submitted to Google.

Codex diagnosed Gemini schema and deadline errors with a synthetic bakery request sent to Google, updated error handling and tested the local application.
