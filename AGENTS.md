# BriefReady project instructions

Start with [TASKS.md](TASKS.md) for progress and links to the relevant guides. Read the guides for your task before coding. When behaviour changes, update the affected guides and checks. Record significant choices in [DECISIONS.md](DECISIONS.md) and actual assistance in [DISCLOSURES.md](DISCLOSURES.md).

These instructions apply across the repository. Use the role sections relevant to the task. One agent can handle multiple roles. Role names describe responsibilities and do not authorise spawning agents.

## Before editing

1. Read [the official problem statement](./BriefReady_Official_Problem_Statement.docx.md) and [Architecture Two](./BriefReady-Implementation-Architecture.md). Follow current event instructions and the official requirements. Use Architecture Two for implementation decisions. Architecture One is historical.
2. Respect the official build window. Planning and research are allowed beforehand subject to event instructions. For implementation, use dates or confirmation already supplied by the user or organiser. If the window is unknown, clarify before building. Keep honest development history.
3. The user owns initial frontend scaffolding unless they explicitly delegate it. Inspect the existing files, package manager, lockfile, scripts and local changes. Preserve unrelated changes. Never reinitialise an existing app.
4. Identify the relevant Architecture Two sections and release checks T01–T16. For a new build follow section 12. For a scoped change, work on the affected behaviour and its dependencies. If requirements conflict, explain the specific decision needed. Resolve routine implementation details independently.

## Product contract for every role

- A freelancer can paste one request, inspect the original beside the findings, correct them, edit and copy the draft, checklist and prioritised questions. Keep the entire flow usable without login, API keys or an AI service.
- Use exactly Confirmed, Unclear and Missing for requirement status. Confirmed and Unclear need exact supporting quotes. Missing needs a reason and no invented quote. Preserve speaker, negation, quantities, dates, conditions and exclusions.
- Only supported, confirmed work enters the checklist. Mark unresolved fields “To be confirmed”. Keep freelancer proposals and AI suggestions separate. Editing text alone cannot establish client agreement. Never send client messages automatically.
- Preserve the three improvements across releases — linked evidence, readiness with reasons and interactive clarification. Use the worked example in section 3 as the shared reference for every role.

## Architecture and domain owner

- Use strict TypeScript and the contracts in sections 6–8. Keep business rules in pure domain functions. The session reducer owns accepted changes. Derive all outputs from the same project state. Avoid duplicate mutable copies of facts.
- Retain immutable source text, stable IDs, speaker attribution and validated UTF-16 spans. Check meaning as well as substring equality. Handle duplicated quotes, conflicts and missing evidence conservatively.
- Recompute affected outputs together. Preserve unrelated manual edits. Reject stale responses by session, run and revision. Undo or redo a whole user action, including dependent changes.
- Score applicable required categories equally. Display counts and blockers. A high percentage cannot override unresolved blockers. Checking off a task does not confirm a requirement.
- Update the architecture, validators, fixtures and consumers together when a shared contract changes. Explain any new runtime dependency or service and why the existing tools cannot meet the need.

## Product design and frontend

- Start with the pasted request and a clear Analyse action. Keep labelled samples optional. Prioritise the review workspace over promotional content. Use plain language and show users what needs their attention next.
- Desktop uses source and findings side by side. On narrow screens use linked views with a return action and restored focus. Support navigation in both directions between findings and exact phrases.
- Reuse existing design tokens and components. If none exist, define shared typography, spacing, surfaces, focus and status styles. Pair each status colour with text or an icon and accessible name. Keep motion optional and respect reduced motion.
- Specify empty, busy, success, partial, error and recovery states. Retain input on failure. Never fake progress, scores or successful copy. Show a selectable fallback when clipboard access fails.
- Follow the React/Vite scaffold and module boundaries in section 5. Keep transient UI state local. Views dispatch commands and read selectors. Keep scoring, extraction, storage and provider calls out of components.
- Verify changed flows in a browser at desktop and mobile widths. Check keyboard navigation, focus, zoom, readable contrast, long text, scrolling and copy preview. Report any unverified behaviour.

## Backend and AI owner

- The default app runs in the browser. Add a backend only for an adopted feature that needs one. Keep optional server code separate from frontend bundles. No database, authentication or particular model is required for the core workflow.
- For optional inference follow section 9 exactly. Validate versioned request and response schemas, restrict provider destinations, enforce size and rate limits, support cancellation and timeouts, and return safe error codes. Keep credentials on the server.
- Treat pasted text and model output as untrusted data. Return candidate findings only. Validate evidence and meaning before accepting claims. Test unsupported additions, ambiguous speakers, negation and conflicting dates.
- Cloud processing requires explicit opt-in, destination disclosure and preview of outgoing text. Never silently switch from local to cloud or resend content. Provider failure must leave the local workflow usable.

## Privacy and persistence

- Default to temporary memory. Keep raw client text out of URLs, logs, telemetry and persistent caches. Render it as inert text. Use synthetic test data. Never commit secrets or private client messages.
- If local saving is adopted, implement section 10. Require explicit saving, validate snapshots on restore, handle conflicts and storage failures, and distinguish reset from deleting a saved project.

## Coordination and completion

- When multiple agents are explicitly assigned, agree on shared types, fixtures and file ownership first. Assign one owner for shared contracts and dependency changes. Use the same example across frontend, domain and backend tests. Coordinate incompatible changes before merging.
- Work in small reviewable steps. Complete the paste-to-copy workflow before optional integrations. Do not expand scope into accounts, collaboration, PDF or cloud hosting without a product decision.
- For each change run relevant available checks using the actual project scripts. Before release run type checking, lint, domain tests, production build and critical browser journeys. Apply section 13, marking optional tests inapplicable only when the feature is absent. Record failures and missing checks honestly.
- Verify the section 3 example produces one site task, four questions and no payments task. After review, page names, deadline year and undo should yield 50%, 50%, 67% and 50% respectively.
- Close each task with changed files, user-visible behaviour, checks and outcomes, limitations and any contract changes. Keep evidence of actual contributions, external services, reused materials and significant AI assistance for disclosures under section 14. Never invent research, test results or individual contributions.
