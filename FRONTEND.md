# Frontend implementation guide

The user owns the initial Vite React TypeScript scaffold. Follow Architecture Two sections 4–8 and [design defaults](DESIGN_SYSTEM.md). Inspect the actual project before adding packages.

| Module under frontend/src | Work and acceptance condition |
|---|---|
| domain | Validate source spans, finding status and relationships. Reject unsupported claims. |
| analysis | Call the [analysis pipeline](AI_ENGINE.md). Return candidates and reviewed changes through the coordinator. |
| session | Own the project in a reducer. Dispatch corrections, answers, undo and reset. Reject stale run IDs and revisions. |
| outputs | Derive brief, tasks, ranked questions, readiness and copy preview from one revision. |
| features/input | Preserve exact input. Explain empty or over-limit submissions without truncation. |
| features/review | Navigate findings and source in both directions. Offer manual correction for missed clauses. |
| features/questions | Edit, order and copy questions. Separate client answers from personal proposals. |
| features/brief and readiness | Preserve unrelated edits, expose stale wording and show why the score changed. |
| adapters | Isolate clipboard, optional storage and optional model I/O. Handle failures without losing work. |

Build the section 3 example end to end first. Use real domain outputs in the UI. Keep filters, focus and uncommitted text local. Clear temporary state on reset. Check the copied text against the preview. See [release tests](TESTING.md).

Dashboard.tsx renders filterable findings and six readiness categories. Open a finding to focus the original evidence or jump to its client answer. Below 761px, Source and the readiness shortcut expose the original request and category navigation.

Answer question opens a modal on the current finding. Keep the Review tab, filter and scroll position on open and cancel. Restore trigger focus on cancel. After saving, focus the next available finding or active filter. Questions remains the bulk editing view. The review sidebar shares document scrolling.

Edit request now reanalyses within the review. Undo restores the previous source. Match answers by stable evidence key, remap unchanged edited lines and keep previous drafts available. Show five priority questions initially, with Show all for the remainder.

Use Match a client reply in Questions for one topic per line. Review each proposal in the existing dialog. Escape cancels and Undo restores the question. Multiple date findings have links in Brief, in request order.

The source and readiness column sticks 14px below the viewport edge above 760px. Long content scrolls within the column. Narrow screens use Source and Back to findings with normal page scrolling.

Compare wording on the Questions tab works without a service. The optional Gemini action previews up to five generated, unresolved, unedited prompts and the original message. Reviewers select individual changes and undo them together. Any changed row invalidates pending recommendations. Local model controls are hidden.

Preview Gemini review requires AI mode and server availability. Send once to Google authorises one review. Applying a new topic adds a Missing detail and never a checklist task.

The local parser checkbox controls initial and repeat analysis. Review shows progress and fallback. On mobile open Source to inspect suggestions. Edits cancel pending checks and manual confirmation is undoable.

AI mode defaults off. Enabling it does not send data. Analyse opens a preview with Continue locally and Send once to Google. Only checked suggestions enter the review. Reset clears AI mode. Source and Questions cloud actions also require AI mode.
