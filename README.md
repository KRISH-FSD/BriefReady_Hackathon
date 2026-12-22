# BriefReady

Turn one client message into an evidence-linked brief, checklist and prioritised questions. Paste a direct client request in English (up to 10,000 UTF-16 units). Review the highlighted wording, correct findings, record client answers and copy the result. Start with the website sample to try it.

## Browser only

Use Node 24 and npm in `frontend`. Run `npm ci`, then `npm run dev` or `npm run build` and serve `dist/` at the site root. React and TypeScript run all required analysis in memory. Refresh clears the session. Copy before closing the tab. A static build needs no account, key or server-side inference.

## Optional local API on Windows

From the repository root, after building the frontend, create an environment with `py -m venv backend/.venv`, then run

```powershell
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8010 --no-access-log
```

Open http://127.0.0.1:8010. The local review uses FastAPI, spaCy and its English parser. When the local parser is available, Analyse request also checks for missed tasks on this device. Uncheck the spaCy option for browser rules alone. No API key or local LLM is needed. To expose the Gemini option set GEMINI_ENABLED=true and GEMINI_API_KEY in the server environment before startup. Keep keys out of Vite, source files and logs. Preview each request and only approve information you are allowed to send to Google. Cloud processing can incur costs. Provider output is a suggestion for review. Errors leave browser analysis available.

## Verification and limits

See [TESTING.md](TESTING.md) for checks and [DISCLOSURES.md](DISCLOSURES.md) for assistance and attribution. Synthetic examples and plan checks measure selected behaviours. Review speaker, conditions, dates, quantities and quotes before sharing. A phrase match can misread intent, particularly with mixed languages, sarcasm and indirect requests. The tool sends no client messages.

[Reproduce the task precision benchmark](bench/TASK_PRECISION.md) with Node 24. From the root run `node bench/tasks.mjs --fresh --validation --recall --complex --final --audit --transfer --errors --strict`.

In Questions, use Compare wording for browser suggestions. Turn on AI mode above the request before analysis to preview a combined Gemini review. AI mode starts off. The task and question previews also require AI mode. Send once to Google asks for original wording and an optional missing topic grounded in the request. Preview before sending, select the wording to keep and apply it in one undoable step. No local model is used in this workflow.
