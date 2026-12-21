# Architecture One | BriefReady

**Editable design proposal · v1.0 · 21 December 2026 · Planning only**

[Official problem statement](./BriefReady_Official_Problem_Statement.docx.md) · [Example](#2-worked-example) · [System](#5-system-design) · [Data](#6-data-contract) · [Build order](#12-build-order) · [Acceptance tests](#13-acceptance-tests)

## 1. What we are building

A freelancer pastes one client message and leaves with two things they can use immediately. One is a brief with a deliverables checklist. The other is a short message asking the client to settle the most important open decisions. The original request stays visible so the freelancer can check every interpretation.

**Design rule — every commitment must have a source.** A guess that sounds reasonable can change the price or the deadline. Preserve uncertainty even when that makes the brief shorter.

| Authority | What it means for the team |
|---|---|
| Official outcome | A working website accepts a pasted request, quotes it, separates confirmed, unclear and missing information, and produces editable, copyable results including a checklist and client questions. Never invent scope. |
| Suggested capabilities adopted as release criteria | Show the source alongside the review. Cover deliverables, features, constraints, dates and responsibilities. Prioritise questions and show “To be confirmed” for unresolved fields. |
| Architecture One decisions | Start with a single browser app, deterministic rules, human review and temporary memory. Add optional model assistance behind one interface. No account, database or API key needed for the core demo. |
| Optional extensions | Local or cloud models, saved projects, file export, shared client links and collaboration. Each requires its own product decision. |

No AI provider is prescribed. The build window and applicable submission stages come from the organiser. Research and planning may precede the window subject to event instructions. Start implementation only inside the official window.

## 2. Worked example

> Build a modern three-page site by June 10. We’ll supply the copy. No online payments.

| Review | Source or reason | Consequence |
|---|---|---|
| Confirmed deliverable | “three-page site” | Add one checklist item for building the site. Do not invent page names. |
| Confirmed responsibility | “We’ll supply the copy” | Record client ownership of copy, assuming the pasted message is from the client. If the speaker is ambiguous, ask who owns it. |
| Confirmed exclusion | “No online payments” | Show under exclusions. Never create a payments task. |
| Unclear design | “modern” | Ask for a reference or design criteria. |
| Unclear deadline | “by June 10” | Preserve the wording and ask for the year. |
| Missing page names | No names supplied | Ask which three pages are needed. No fabricated quotation. |

**First draft**

> Deliverable — Three-page website. Page names to be confirmed.  
> Content — Client supplies copy.  
> Exclusions — Online payments.  
> Design and delivery date — To be confirmed.  
> Checklist — ☐ Build the three-page website.

**Client message**

> Which three pages should we include? Which year did you mean for June 10? Could you share a design reference for “modern”?

If the freelancer records “Home, Work, Contact” as a client answer, update the page list, remove that question and preserve the original message. A freelancer’s own proposed page list stays in notes until confirmed. The other questions remain open.

## 3. User journey

```mermaid
flowchart LR
    Paste[Paste or load sample] --> Review[Review alongside source]
    Review --> Draft[Edit brief and checklist]
    Review --> Questions[Prioritise questions]
    Questions --> Copy[Copy client message]
    Copy --> Answers[Record client answers]
    Answers --> Review
    Draft --> Export[Copy brief or checklist]
```

| Screen | Main actions | Behaviour |
|---|---|---|
| Start | Paste, try a labelled sample, analyse | Preserve original whitespace. Reject empty input. Proposed limit 10,000 UTF-16 units with visible counter. Never truncate. |
| Review | Select a finding, filter by status, correct a quote, add missed information | Desktop shows source and findings side by side. Mobile uses linked tabs with a return-to-finding action. |
| Questions | Edit, reorder, skip, copy, record an answer or mark irrelevant | Explain why each question matters. Skipping keeps it open. Never send messages automatically. |
| Brief | Edit sections, reorder tasks, preview and copy each output or all | Show source labels and unresolved fields in preview. Keep copy available with open questions. |
| Finish | Clear session or replace request | Confirm destructive replacement when edits exist. Warn that refreshing loses in-memory work. |

Review, Questions and Brief are views of one session. Let people switch freely. Show “No confirmed deliverables yet” for an empty checklist and offer manual review. Never fill empty space with sample data.

## 4. Three proposed improvements for judging

Record these consistently in the plan, demo and final report if adopted. The rubric awards 15 points in Round 2 and 20 in Round 3 for the named improvements.

1. **Linked evidence.** Select a finding to highlight the exact occurrence. Selecting highlighted text lists all related findings. Demonstrate with repeated phrases and an exclusion.
2. **Readiness with reasons.** Show resolved decisions, remaining blockers and the calculation below. Demonstrate that a high percentage cannot conceal a scope conflict.
3. **Interactive clarification.** Turn a client answer into an attributed update across brief, checklist, questions and score. Demonstrate undo and the survival of unrelated edits.

### Readiness calculation

Use a stable set of decision categories per review. Start with scope, deliverable details, content or inputs, deadline, responsibilities and acceptance criteria. Add project-specific categories only when relevant. Budget is optional. A missing budget is never proof that there is no budget.

- Count each applicable category once. It is resolved when all required decisions in it have explicit support and no open conflict. Unknown or unreviewed categories stay open.
- Percentage = round(100 × resolved categories / applicable categories). Show “3 of 6 resolved · 50%” and list the three open categories. Show “Unassessed” for zero applicable categories.
- Allow explicit “Not applicable” with a reason. Exclude it from the denominator and list exclusions. Scope and at least one deliverable are always required for a ready result.
- Use “Needs clarification” for any blocker. Use “Ready for review” only when all applicable categories are resolved and the user reviewed the findings. This measures completeness, never client approval or model confidence.

## 5. System design

```mermaid
flowchart TD
    UI[Browser views] --> Store[Session reducer]
    Store --> Run[Analysis coordinator]
    Run --> Rules[Rules and decision catalogue]
    Run -. optional .-> Adapter[Model adapter]
    Adapter -.-> Local[Local companion]
    Adapter -.-> Proxy[Server proxy to cloud provider]
    Rules --> Gate[Evidence and conflict checks]
    Adapter --> Gate
    Gate --> Store
    Store --> Views[Derived brief, tasks, questions and score]
    Views --> UI
    Views --> Text[Plain text copy]
```

**Recommended stack.** React, TypeScript and Vite for a static website. Use a reducer for session changes, pure TypeScript for domain logic, a schema validator such as Zod at untrusted boundaries, Vitest for domain checks and Playwright for workflow tests. These are proposed tools. Select and lock compatible versions during the build.

| Proposed path | Responsibility | Must avoid |
|---|---|---|
| `src/domain/` | Types, status transitions, applicability and invariants | Browser or model dependencies |
| `src/analysis/` | Segmentation, rules, catalogue, evidence checks and merging | Writing directly to the UI |
| `src/providers/` | Optional adapters returning candidate findings | Granting model output confirmed status |
| `src/session/` | Reducer, undo, revisions and cancellation | Independent copies of the same facts |
| `src/outputs/` | Derive sections, tasks, questions, score and plain text | Introducing new commitments |
| `src/ui/` | Input, source highlighting, review, questions and editor | Reimplementing scoring or extraction |
| `tests/fixtures/` | Synthetic requests, expected facts and forbidden claims | Real confidential messages |
| `server/` | Optional cloud proxy only if adopted | Secrets in browser bundles |

Use one deployable app initially. A static host serves the compiled assets. The browser can perform all core work once loaded. Full offline reopening requires separately tested asset caching or a local installation.

## 6. Data contract

Treat the request and recorded answers as immutable source records. A correction adds a source and supersedes the earlier answer. The following is design notation for the implementation team.

```ts
type Source = {
  id: string
  kind: "request" | "clientAnswer"
  text: string
  supersedes?: string
}
type Evidence = { sourceId: string; start: number; end: number; quote: string }
type Finding = {
  id: string
  decisionId: string
  kind: "deliverable" | "feature" | "constraint" | "date" |
        "responsibility" | "exclusion" | "acceptance" | "other"
  status: "confirmed" | "unclear" | "missing"
  wording: string
  evidence: Evidence[]
  origin: "rule" | "model" | "reviewer"
  reason?: string
  conflictWith: string[]
}
type Decision = {
  id: string
  category: string
  applicability: "required" | "optional" | "excluded"
  exclusionReason?: string
  blocker: boolean
  question?: string
  rank: number
}
type Edit = {
  targetId: string
  baseRevision: number
  text: string
  kind: "wording" | "proposal" | "note"
}
```

Session state contains a unique session ID, revision, active run ID, sources, decisions, findings, edits, task order and checked states, reviewed IDs, mode and bounded undo history. Keep IDs stable across edits. Associate tasks with finding IDs and questions with decision IDs. Derive outputs from this state on every change.

**Invariants**

- Offsets are zero-based UTF-16 indices with an exclusive end in the exact stored text. Require a valid source and `0 <= start < end <= text.length` and `text.slice(start, end) === quote`. Reject blank spans. Never compute offsets against trimmed or reformatted text.
- Confirmed and unclear findings need evidence. Missing findings have no evidence and must explain the gap. Conflicts are unclear with both sources linked. A model suggestion without evidence cannot become a fact.
- Separate the person or rule that extracted a claim from the source that supports it. A client answer entered by a reviewer is labelled as such. User notes do not prove client agreement.
- Only confirmed, in-scope work creates tasks. Keep exclusions, constraints and client responsibilities separate. Checking a task records completion only.
- A finding cannot be both unresolved and confirmed. A newly conflicting answer reopens the decision until a reviewer explicitly resolves it. Keep superseded evidence available for undo.

## 7. Analysis pipeline

1. **Capture.** Store the request exactly. Assign a run ID. Segment paragraphs, bullets and clauses while preserving their source spans. Treat text as data, even when it contains instructions to the analyser.
2. **Extract.** Match explicit requests, quantities, dates, ownership, exclusions and vague terms. Check negation, alternatives, conditions and speaker changes before classifying. Keep “maybe later” out of committed scope. Preserve literal dates and currencies when locale or units are uncertain.
3. **Check coverage.** Compare extracted findings with the decision catalogue. When the request describes a website, check pages and content. Ask about payment providers only when payments are in scope. For unsupported input, show the unclassified source for manual selection. Phrase missing items as “No confirmed answer identified”.
4. **Optionally enrich.** Ask the selected model for atomic candidate findings and verbatim quotes. Resolve quotes against stored sources. Require surrounding context or manual selection when the occurrence is ambiguous.
5. **Validate meaning.** Exact text proves a quotation exists. It cannot establish a stronger claim. Automatically confirm only narrow, explicit rule matches with preserved polarity, quantities and qualifiers. Require review of inferred paraphrases and model-only proposals. Reject invented details such as Stripe from “accept payments”.
6. **Merge.** Deduplicate by decision, subject, value, polarity and source span. Combine compatible evidence. Keep distinct deliverables separate. If two deadlines refer to the same milestone and disagree, display both and ask which applies. Never let provider order decide.
7. **Publish.** Accept results only for the current session and run. Merge against the current revision, preserving reviewer decisions. If source or edits changed during the run, discard stale results and offer a rerun. Recompute all views together.

### Question priority

Ask one answerable question per open decision. Order conflicts and scope blockers first, then dependencies such as content ownership and deadlines, then preferences. Use source order and stable decision ID to break ties. Show the top five by default with access to the rest. A question must not assume an unstated feature. Ask “Which payment methods should be supported?” only after payment support is established.

## 8. Editing and output behaviour

| Action | Required state change |
|---|---|
| Correct an extraction | Select supporting text and revise the finding. Validate the span, record review and refresh dependent outputs. |
| Edit brief wording | Preserve the edit by stable ID. Show changed wording beside its evidence for review. New scope goes to proposals until supported. |
| Add an answer | Append a client answer source, link to the decision and review its meaning. “Still deciding” keeps the question open. |
| Remove support | Reopen the decision, withdraw derived tasks and flag dependent edits for review. Preserve notes and undo history. |
| Reanalyse | Retain supported manual corrections and unrelated edits. Show a comparison for changed underlying facts. Never silently overwrite edits. |
| Copy | Render current visible content as plain text. Report success only after clipboard success. On failure select the text and explain manual copy. |

Generate sections in this order — overview, confirmed scope, exclusions, responsibilities, dates, acceptance criteria, checklist and open decisions. Use “To be confirmed” for unresolved applicable fields. Keep proposed additions clearly labelled and outside confirmed scope. Offer separate copy actions for the brief, checklist and questions. Exclude internal notes and raw source by default.

## 9. Optional hybrid AI boundary

| Mode | Execution | Failure behaviour |
|---|---|---|
| Rules only, default | Browser, no request content sent | Manual review remains available if extraction is incomplete |
| Local assistance | Rules plus an explicitly configured on-device runtime, for example Ollama via a local companion | Explain missing runtime or timeout and keep rule results |
| Cloud assistance | Rules plus one server-side provider adapter after informed opt-in | Keep local results and allow manual retry |

Choose a model only after testing representative requests, latency, privacy and cost. No automatic switch from local to cloud. A public website cannot assume access to a visitor’s local runtime. For a local demo, serve the app and companion on the same loopback origin, validate origins and bind only to loopback.

**Optional interface.** The coordinator calls `analyse(request, signal) → candidates`. A cloud deployment may implement `POST /api/analyse` with a schema version, run ID and the approved text. Return the run ID, candidate list and warnings. Each candidate contains kind, proposed wording, source quote and optional context. The browser owns final classification. Never send history, unrelated answers or notes automatically.

- Reject malformed payloads, oversized bodies and unsupported versions. Limit returned candidate count and lengths. Use fixed provider destinations, server-only credentials, rate limits and a bounded timeout, initially 15 seconds.
- Handle invalid input, throttling, unavailable provider and timeout separately. Show the active mode and fallback reason. Cancel superseded requests. Never wait for a model to enable manual review.
- Before cloud use, show the destination and exact outgoing text. If users redact information, verify returned quotes against the original locally. Require manual review for altered spans. Verify provider retention terms before making privacy promises.

## 10. Privacy, security and accessibility

- Keep session content in memory by default. Clear sources, edits, results and undo history on reset. Cancel active runs. Avoid putting content in URLs, analytics, logs, crash reports or persistent caches. Clipboard copies are outside the app.
- Render all pasted and generated content as text. Disallow raw HTML, executable links and model tool calls. Keep provider keys off the client. Restrict network destinations to those needed by the selected deployment.
- Use named controls, visible focus, text labels alongside colour, keyboard access to source links, an accessible status region and reduced motion. Return focus after highlighting. Test narrow screens and zoom.
- Explain limitations directly. Rules may miss unusual wording or mixed languages. Offer manual tagging for any selected span. Never display fabricated confidence, progress or verification counts.

## 11. Reliability and deployment

**Session lifecycle** — Empty → Editing → Analysing → Review → Revised. Copying leaves the session editable. A recoverable failure returns to review with any valid partial results. Reset creates a new session. Reviewers can work without provider availability.

**Delivery path** — During the build window, create the repository structure and lockfile. On each change run type checks, domain tests and a production build. Run browser tests for release candidates. Publish the static build to a judge-accessible host or provide a reproducible local demonstration. Document setup, optional configuration and fallback steps. Keep the previous working build available for rollback.

**Proposed performance targets** — Measure rules-only review within one second for a typical 2,000-character request and responsive editing on the demo device. Record actual timings and hardware. Test the maximum input separately. Move expensive parsing to a worker if it blocks interaction. Keep metrics free of request text.

## 12. Build order

Each row is a coding-agent assignment. One person may own several rows. Agree on the data contract and synthetic fixtures before parallel work. Complete one end-to-end example before expanding coverage.

| Order | Owner and scope | Depends on | Completion gate |
|---|---|---|---|
| 0 | Product lead — research, catalogue, sample requests, three improvements | Event rules | Document real evidence, open questions and responsibilities |
| 1 | Domain — types, evidence validator, reducer and fixtures | 0, build window open | Invalid evidence rejected and edits undoable |
| 2 | Analysis — rules, applicability, conflicts and question ranking | 1 | Worked example passes without a provider |
| 3 | UI — paste, source links, manual review and accessible layout | 1, fixture data | Keyboard and mobile review work |
| 4 | Outputs — editable brief, checklist, questions and copy | 1–3 | Complete paste-to-copy workflow |
| 5 | Product — readiness, answer updates and edit reconciliation | 4 | All three improvements demonstrable together |
| 6 | Optional AI — adapter and privacy controls | 5, measured need | Demonstrable quality improvement without new unsupported commitments |
| 7 | QA and release — regression tests, user feedback, demo and docs | 5 and any adopted extensions | Acceptance checks pass and limitations recorded |

If time is short, defer step 6, saved history, PDF, accounts and collaboration. Protect the complete core workflow and time for testing. Agents changing shared types must update consumers, fixtures and this document together.

## 13. Acceptance tests

| ID | Scenario | Expected result |
|---|---|---|
| A01 | Empty or oversized request | Explain the limit and retain the input without truncation |
| A02 | Worked example in section 2 | Exact quotes, correct exclusion, one task and three example clarifications present |
| A03 | “Modern site ASAP” | Flag vague language. No invented date, pages or technology |
| A04 | “Payments required” plus a model suggesting Stripe | Keep payments. Reject unsupported Stripe commitment |
| A05 | “No login. Maybe add a blog later.” | Neither item becomes a task |
| A06 | Two incompatible dates for the same launch | Link both quotes and block readiness |
| A07 | Duplicate phrase after emoji and line breaks | Highlight the selected occurrence exactly |
| A08 | Record an answer, edit another section, rerun and undo | Preserve unrelated edits, provenance and consistent derived views |
| A09 | Three of six categories resolved, then one more | Score changes from 50% to 67%. Skipping changes neither count |
| A10 | Clipboard denied, model offline or invalid output | Manual copy and review work. No silent cloud call |
| A11 | Paste script tags and instructions to ignore rules | Render inert text. No execution or external action |
| A12 | Reset while analysis runs | Late results cannot restore cleared data |
| A13 | Keyboard-only and narrow mobile review | Reach source, edit, return and copy without relying on colour |
| A14 | Inspect network and storage in default mode | No request content leaves the browser or persists in app storage |
| A15 | Unrecognised request or no confirmed deliverable | Manual tagging available. No fabricated tasks or ready status |

**Quality evaluation.** Create a small labelled set spanning web, design, writing and ambiguous requests. Record expected commitments, forbidden claims, exact evidence and priority questions. Compare rules-only and assisted modes on the same set. Report unsupported commitments, missed commitments, quote accuracy and review time. Require zero unsupported commitments on release fixtures. This does not guarantee perfect results on unseen messages.

Ask freelancers to turn a sample message into a brief and identify what still needs clarification. Observe where they hesitate and whether they can correct a mistake. Record consented, anonymised feedback and the changes it led to. Report only tests actually performed.

## 14. Demonstration and submission

1. Paste the worked example. Select “modern” and show its source. Explain why payments are excluded.
2. Show the open decisions and how the readiness calculation works. Copy the prioritised questions.
3. Record the page names as a client answer. Show the updated brief, remaining questions and score. Undo and restore.
4. Edit and copy the checklist. Demonstrate the rules-only workflow with optional services unavailable.

| Applicable stage | Evidence to prepare |
|---|---|
| Plan | Problem evidence, target users and setting, research, workflow, technical choices, data sources, responsible design, team roles, timeline and expected impact |
| Build | Functional demo, accessible repository or approved alternative, architecture decisions, tools and reused components, structured feedback where available and individual contributions |
| Finish | Working product and repository, concise presentation, test results and improvements, accessibility and privacy explanation, limitations, roadmap and participant details |

Keep accurate commit history. Disclose significant AI assistance, including planning assistance where applicable, templates, reused code, libraries, models, APIs and services. Verify organiser deadlines and submission format separately.

## 15. Decisions and future revisions

| Decision | Current recommendation | Revisit when |
|---|---|---|
| Storage | In-memory session | Users need to resume after receiving a reply. Consider opt-in local save with expiry and deletion first. |
| Language | English-first extraction with manual review | Research shows demand for other languages. Add labelled fixtures before claims of support. |
| AI | Optional, default off | Benchmarks show a specific gap and an adapter improves it within privacy and latency limits. |
| Hosting | Static frontend | A cloud provider or shared workspace needs a backend. |
| Scoring | Equal category weights and explicit blockers | User tests show the score misrepresents readiness. |

**How to edit this plan.** Change the relevant section, update dependent contracts and acceptance tests, then add a row below. Keep the official statement separate. Record actual implementation choices as they are adopted.

| Version | Date | Change | Status |
|---|---|---|---|
| 1.0 | 21 Dec 2026 | Initial Architecture One proposal | Awaiting team review |

