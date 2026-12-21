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

Open http://127.0.0.1:8010 and expand Check for missed tasks after analysis. The Vite preview port serves only static assets. For AI install llama3.2:3b in Ollama and use ./backend/start.ps1 -WithModel for CPU preloading. Restart with this flag if the model unloads and checks time out. Browser rules run by default. Check phrases sends only the original request to the loopback API. Include local AI adds Ollama for short requests. Errors leave the browser review intact.

Optional Gemini — set GEMINI_ENABLED=true and GEMINI_API_KEY in the server process environment before starting. GEMINI_MODEL defaults to gemini-3.5-flash-lite. Only the previewed source is sent with explicit per-request consent, an eight-second timeout and no automatic retries. Never put keys in frontend variables. Use anonymised data. Unpaid services can use submissions to improve products.

The questions engine uses the same restricted POST endpoint and per-request Gemini consent header. It accepts at most five targets and sends the previewed request and wording choices with spaCy dependency positions. Only validated choice IDs and bounded reason codes come back. With no parser it uses empty syntax hints. Never include credentials in browser code.
