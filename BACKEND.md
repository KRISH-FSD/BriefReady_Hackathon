# Optional backend guide

The first release can run as a static site. Create a server only when an adopted feature needs it. Architecture Two section 9 owns the wire contract.

| Mode | Boundary |
|---|---|
| Rules | Browser only. Verify no client content leaves the device. |
| Local | Same-origin loopback companion with host and origin validation. Restrict runtime destinations. |
| Cloud | HTTPS server endpoint with explicit user opt-in and preview of outgoing text. Keep provider credentials server-side. |

For POST /api/analyse validate version, run ID, source ID and approved text. Enforce section 9 limits before parsing large bodies. Apply rate and concurrency limits, cancellation and timeout. Validate model responses and return candidates only. Do not accept arbitrary provider URLs.

Map invalid input to 400, oversized input to 413, throttling to 429 and upstream failures to 502–504. Return safe error codes without raw payloads. Never log request text or keys. No automatic retries or provider switching.

Before enabling a mode, verify consent, restricted origins, secret isolation, timeout, malformed responses, cancellation and rules-only recovery. Document actual configuration names without values in setup instructions. Record provider details in [disclosures](DISCLOSURES.md).

## Local review service
Run from the project root in Windows PowerShell with Python 3.10 and Node 24.

    npm.cmd --prefix frontend ci
    npm.cmd --prefix frontend run build
    python -m venv backend/.venv
    backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
    backend/.venv/Scripts/python.exe -m pytest backend
    ./backend/start.ps1

Open http://127.0.0.1:8010. The loopback service advertises initialNlp and parser when English parser weights are available. The checked spaCy option sends the original request once per analysis to the same-origin patterns endpoint. No cloud consent or LLM is involved. Check phrases remains a manual retry. The static Vite preview works with browser rules alone.

Optional Gemini — set GEMINI_ENABLED=true and GEMINI_API_KEY in the server process environment before starting. GEMINI_MODEL defaults to gemini-3.5-flash-lite. The separate task-only request sends just the previewed source with explicit per-request consent, a 14-second timeout and no automatic retries. Never put keys in frontend variables. Use anonymised data. Unpaid services can use submissions to improve products.

The questions engine uses the same restricted POST endpoint and per-request Gemini consent header. It accepts at most five targets and sends the previewed request and wording choices with spaCy dependency positions. With dynamic set to true, return up to five drafts with target ID, topic, question and source evidence. Reserve ID -1 for at most one new topic. Legacy requests still receive choice IDs and reason codes. With no parser it uses empty syntax hints. Never include credentials in browser code.

AI mode uses engine=review for one Gemini call with explicit per-run consent. It returns up to ten task quotes, five ambiguity quotes, up to three conflict pairs and five question drafts. The server adds local syntax hints and, when phrase checking is selected, up to 30 candidate positions. On startup the backend also reads the three Gemini settings from its own ignored .env file. Process settings take priority. Without credentials only local workflows are offered.

Object suggestions follow the direct object and coordinated noun heads. Compare English UD obj to spaCy dobj/obj with python bench/attachment.py in the backend environment. Uses gold token boundaries, 150 object-bearing sentences per split. UD English EWT is CC BY-SA 4.0, see https://universaldependencies.org/treebanks/en_ewt/. No weights changed.

Use parallel multiword nominal spans for coordinated direct requests where dependency attachments conflict. Keep ordinary dependency matching for other objects. Guard client-side supply commitments and discussion prompts. Return only review candidates.


## 23 December 2026 — Rules and grammar review

Local analysis also reads frontend/src/qualityTerms.json. Keep both generated vocabulary and lexicon beside the backend when running locally. The grammar path recognises explicit role predicates and passive obligations. Suggestions require review. Run bench/local_browser.py with the backend interpreter after building the normal frontend to exercise Chrome and the real parser.


## Recognition across sections and inline evidence

The parser excludes hiring sections, dangling prepositions and modifiers whose heads lie beyond a match. The same section guard protects cloud task and ambiguity suggestions. Review finding roles now include objective and constraint. Rebuild and restart both sides together. The review prompt treats goals as context and eligibility remains subject to local validation.

Gemini uses response_json_schema with strict local validation. The SDK deadline is 14 seconds and the server limit is 15 seconds. No automatic retries.
