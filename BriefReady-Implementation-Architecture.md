# Architecture Two | BriefReady

**Version 2.0 · 21 December 2026 · Editable implementation plan · No build or test results claimed**

[Official brief](./BriefReady_Official_Problem_Statement.docx.md) · [Architecture One](./BriefReady-Concept-Architecture.md) · [Example](#3-worked-example) · [Contracts](#6-domain-contracts) · [Build sequence](#12-build-sequence) · [Release tests](#13-release-tests)

## 1. Start here

A freelancer pastes one request from chat or email. Within one workspace they can verify what was requested, correct the review, copy a brief and checklist, and ask the client what still needs deciding. A small team can use the copied brief during handoff. The intended benefit is fewer disagreements about scope. Measure this through user testing before claiming impact.

**For coding agents.** Follow the applicable event instructions and official statement first. Use this plan for implementation choices where Architecture One differs. Treat code blocks as contract descriptions for future implementation. The user owns initial frontend scaffolding. Inspect the resulting project before adding dependencies. Start at section 12 when the official build window opens.

| Source | What to do | What to avoid | Verification |
|---|---|---|---|
| Official outcome | Turn a single paste into an editable, copyable draft with quotes, checklist and client questions | Inventing work, dates, ownership or commitments | T01–T04 |
| Suggested capabilities adopted here | Show the original beside the review. Extract deliverables, features, constraints, dates and responsibilities. Cite Confirmed and Unclear points. Explain Missing decisions. | Treating vague wording as precise or attaching invented evidence to gaps | T02–T06 |
| Suggested outputs adopted here | Use confirmed facts for scope and tasks. Show “To be confirmed” for open fields. Prioritise a short client message. | Hiding unknowns or requiring client contact through the app | T01, T07–T09 |
| Design choices | Linked evidence, transparent readiness and interactive clarification | Presenting these particular improvements, AI, login, a database or integrations as organiser requirements | T05, T08–T10 |

## 2. Decisions after reviewing Architecture One

| Earlier question | Decision for v2 | Reason |
|---|---|---|
| Can rules understand arbitrary conversations? | Start with narrow rules and manual correction. Permit an optional model to suggest extra findings. | Complex wording and negation can defeat either approach. Preserve uncertain clauses for review. |
| Can a valid quotation prove a claim? | Check meaning, speaker, conditions and polarity separately. | “We don’t need Stripe” contains “Stripe”. |
| Are origin and status interchangeable? | Separate evidence source, extraction method, review state and requirement status. Keep proposals outside confirmed facts. | A reviewer can accurately extract client wording or invent a suggestion. |
| Should scoring use the previously suggested weights? | Keep equal categories with project-specific decisions and explicit blockers. | No research supports those weights yet. Category counts are easy to explain and test. |
| Should drafts persist? | Temporary by default. Offer explicit local save after the core flow works. | Client answers may arrive days later. Sensitive requests need a clear retention choice. |
| How many questions can a decision have? | Many questions per decision, with distinct IDs, history and linked answers. | A single answer may resolve only part of a decision. |
| Which backend? | Static frontend first. Optional TypeScript server endpoint for cloud access or a loopback companion for local inference. | The core path needs neither server credentials nor a second language. |

## 3. Worked example

Assume the user identifies this as a direct client message.

> Build a modern three-page site by June 10. We’ll supply the copy. No online payments.

| Decision | Review and evidence | Output |
|---|---|---|
| Scope | Confirmed “three-page site” and “No online payments” | Build one three-page site. Record payments as excluded. |
| Deliverable details | Unclear “modern”. Missing page names. | Ask for a reference and the three names. |
| Inputs | Confirmed “We’ll supply the copy” | Copy is supplied. |
| Responsibility | Confirmed “We’ll supply the copy” | Client supplies the copy. This does not establish copyright ownership. |
| Deadline | Unclear “by June 10” | Retain the date phrase. Ask which year. |
| Acceptance | Missing completion criteria | Ask what must be true for approval. |

If the speaker is unknown, keep the supplier unclear. The same quote may support two distinct decisions. Review each independently.

**Copyable draft after review**

> Scope — Three-page website.  
> Exclusion — No online payments.  
> Content — Client supplies copy.  
> Page names and design — To be confirmed.  
> Deadline — To be confirmed (client wrote “by June 10”).  
> Acceptance criteria — To be confirmed.  
> Checklist — ☐ Build a three-page website.

**Prioritised message**

> Which three pages should we include? Which year do you mean by June 10? What will you check before approving the site? Could you share a visual reference for “modern”?

**Expected progression.** After review, scope, inputs and responsibility are resolved. That gives 3/6 or 50%. Recording “Home, Work, Contact” closes only the page question. The score stays at 50% because design is still open. Recording a confirmed year closes the deadline and gives 4/6 or 67%. Undoing the year returns to 50% and restores its question. No answer creates a payment task.

## 4. Workspace and interaction

```mermaid
flowchart TD
    Start[Paste or try sample] --> Analyse[Analyse locally]
    Analyse --> Review[Review source and findings]
    Review --> Brief[Edit and copy draft]
    Review --> Ask[Edit and copy questions]
    Ask --> Answer[Record client answer]
    Answer --> Review
    Review --> Save[Optional local save]
    Save --> Resume[Reopen and validate]
    Resume --> Review
```

| View and components | Interaction | Empty, error and mobile behaviour |
|---|---|---|
| Start — RequestInput, SamplePicker, ModePicker | One text area, character count, sample and Analyse. Replace sample on demand. | Reject whitespace and over 10,000 UTF-16 units without truncation. Retain input. Label samples. |
| Review — SourcePane, FindingList, EvidenceLink | Select a finding to scroll to its exact phrase. Select a phrase to show all linked findings. Support manual selection and correction. | Missing items explain the gap. Narrow screens use linked tabs and restore focus. Provide keyboard-accessible clause selection. |
| Progress — ReadinessSummary, BlockerList | Show counts, open decisions, exclusions and actions. | Display “Unassessed” when there are no applicable categories. Never rely on colour alone. |
| Questions — QuestionQueue, AnswerEditor | Edit, reorder, skip, copy selected questions and record a client answer or personal proposal. | Show remaining count beyond the first five. Keep skipped items open. No automated sending. |
| Brief — SectionEditor, TaskList, CopyPreview | Edit wording, reorder tasks, check off work, copy each section or the full draft with source references. | Keep incomplete drafts copyable. If no confirmed work exists, show an empty checklist and a review action. |
| Session — HistoryControls, SaveDialog | Undo, redo, explicit save, resume, delete or start over. | Explain temporary mode. Confirm replacement when unsaved work would be lost. Distinguish clearing memory from deleting a saved copy. |

Use visible focus, semantic headings, labelled controls, reduced motion and a polite live region for completion and copy feedback. Keep the source selectable. Show only actual processing states. Clipboard failure opens selectable plain text with manual copy instructions.

## 5. Runtime and frontend boundaries

```mermaid
flowchart LR
    UI[React views] --> Actions[Session commands]
    Actions --> Engine[Analysis coordinator]
    Engine --> Rules[Local rules]
    Engine -. opt in .-> Provider[Local or cloud adapter]
    Provider --> Gate[Candidate validation]
    Rules --> Gate
    Gate --> State[Session reducer]
    Actions --> State
    State --> Selectors[Derived outputs]
    Selectors --> UI
    State -. explicit save .-> Disk[(IndexedDB)]
    Disk --> Restore[Validate and migrate]
    Restore --> State
```

**Proposed baseline.** React, Vite and strict TypeScript. Use a reducer with context and pure selectors. Keep local UI state such as focus, filters and incomplete text edits in components. Use Zod or an equivalent runtime validator for external data. Tailwind, shadcn/ui, Lucide and motion effects are optional presentation choices. Prefer the existing scaffold’s conventions.

| Under frontend/src | Owns | Boundary |
|---|---|---|
| app, components | App shell, accessible primitives, error boundary | No extraction or scoring |
| features/input, review, questions, brief, readiness | Screens and view-specific components | Dispatch commands and read selectors |
| domain | Contracts, invariants, catalogue, conflict and resolution rules | Pure TypeScript, no browser access |
| analysis | Segmenter, local rules, candidate validation and merge | Return findings without mutating state |
| session | Reducer, command coordinator, revisions, undo and redo | Sole writer of accepted session state |
| outputs | Brief, checklist, questions, score and plain-text serializers | No new facts, no provider calls |
| adapters | Clipboard, IndexedDB, local companion and cloud transport | Validate all external data |
| tests under frontend, alongside src | Fixtures, integration and browser tests | Synthetic or explicitly authorised data only |

Dependency direction runs from views through session and outputs to domain. Inject adapters into the coordinator. Avoid circular imports. Reuse the scaffold’s package manager and lockfile. Keep optional server code outside the browser bundle.

## 6. Domain contracts

The following TypeScript describes the stored records and derived results. Use unique stable IDs per entity and validate foreign keys at runtime. Arrays in a record are ordered when order affects display.

```ts
type ID = string
type Category = "scope" | "details" | "inputs" | "deadline" |
                "responsibility" | "acceptance"
type Kind = "deliverable" | "feature" | "constraint" | "date" |
            "responsibility" | "exclusion" | "acceptance" | "other"
type Source = {
  id: ID
  kind: "request" | "clientAnswer"
  speaker: "client" | "unknown" | "mixed"
  text: string
  questionIds: ID[]
  supersedes?: ID
}
type Span = { sourceId: ID; start: number; end: number; quote: string }
type Claim =
  | { status: "confirmed"; evidence: [Span, ...Span[]] }
  | { status: "unclear"; evidence: [Span, ...Span[]]; reason: string }
  | { status: "missing"; evidence: []; reason: string }
type Finding = Claim & {
  id: ID
  decisionId: ID
  kind: Kind
  text: string
  method: "rule" | "model" | "reviewer"
  reviewed: boolean
  conflicts: ID[]
  replaces: ID[]
}
type Decision = {
  id: ID
  category: Category
  subject: string
  applicability: "required" | "optional" | "excluded"
  exclusionReason?: string
  blocker: boolean
  dependsOn: ID[]
}
type Question = {
  id: ID
  decisionId: ID
  text: string
  priority: 1 | 2 | 3
  order: number
  state: "open" | "skipped" | "answered" | "withdrawn"
  resolvedBy: ID[]
}
type Proposal = {
  id: ID
  decisionId: ID
  author: "freelancer" | "model"
  text: string
}
type Edit = {
  target: "section" | "task" | "finding"
  targetId: ID
  supportingIds: ID[]
  baseRevision: number
  text: string
  state: "pending" | "verified" | "stale"
}
type TaskPreference = { taskId: ID; order: number; done: boolean }
type Project = {
  id: ID
  revision: number
  sources: Source[]
  findings: Finding[]
  decisions: Decision[]
  questions: Question[]
  proposals: Proposal[]
  edits: Edit[]
  taskPreferences: TaskPreference[]
}
type Snapshot = { schemaVersion: 2; savedAt: string; project: Project }
type Session = {
  sessionId: ID
  mode: "rules" | "local" | "cloud"
  project: Project
  run?: { id: ID; baseRevision: number }
  past: Project[]
  future: Project[]
  lastSavedRevision?: number
}
type Task = { id: ID; text: string; supportingIds: ID[]; done: boolean }
type Section = { id: ID; text: string; supportingIds: ID[] }
type Readiness = {
  applicable: Category[]
  resolved: Category[]
  blockers: ID[]
  percent: number | null
  label: "Unassessed" | "Needs clarification" | "Ready for review"
}
type Output = {
  brief: Section[]
  tasks: Task[]
  questions: Question[]
  readiness: Readiness
}
```

**Integrity rules**

1. Exactly one original request per analysed project. Answers are immutable sources linked to one or more questions. Corrections add a new source. Use supersession for an explicit correction, and preserve unrelated claims from the older source.
2. Each finding belongs to one decision. Many findings can cite the same span. One decision can have multiple questions. A question’s resolvedBy references supporting finding IDs. No cycles in dependencies, replacements or supersession.
3. Store conflicts symmetrically. Conflicting claims about the same subject and milestone are Unclear until reviewed. An active finding has no active replacement. Preserve earlier versions for traceability. Proposals have no authority to resolve a decision.
4. Derive tasks from confirmed positive work only. Each task links to all supporting findings. Use a stable work-item ID derived from the decision and atomic action, independent of display text. Split composite actions first. Reset completion if scope changes materially.
5. Evidence uses zero-based UTF-16 offsets, end exclusive, measured against the captured string. Require nonblank text, valid boundaries and exact equality of source.slice(start, end) and quote. Never trim or normalise the stored source. Split overlapping highlights at span boundaries and retain every link.

## 7. Analysis and validation

| Step | Operation | Conservative behaviour |
|---|---|---|
| Capture | Assign session, revision and run IDs. Segment messages, bullets and clauses with original offsets. | Unclear speaker stays unknown. Preserve unclassified clauses for selection. |
| Extract | Identify requests, quantities, limits, dates, ownership, exclusions and vague terms. Check negation, conditionals, alternatives and future intent first. | “Maybe later” remains open. “No payments” is an exclusion. Do not infer currency, year or technology. |
| Catalogue | Start with six categories. For websites consider pages and content. For design consider formats and approval. For software consider workflows and acceptance. | A catalogue suggests questions only. Ask about payment providers only if payments are in scope. Budget is optional. |
| Enrich | If enabled, request atomic suggestions and exact quotes. | Model-only claims remain staged proposals until validated and reviewed. Never use generated text as client evidence. |
| Validate | Locate each quote, check context, speaker, polarity, quantities, conditions and named entities. | Repeated quotes need context or manual selection. Reject a payment provider invented from “accept cards”. |
| Merge | Match subject, action, milestone, polarity and value. Union compatible spans. Preserve different actions and explicit manual decisions. | Conflicting values reopen a decision. Distinct milestones may have different dates. No last-writer-wins rule. |
| Fill gaps | For each required decision without support, generate one Missing finding and a reason. | If the source addresses it vaguely, use Unclear instead. State “No confirmed answer identified” when extraction is uncertain. |
| Publish | Commit validated records atomically, then derive all views. | Ignore stale results. Provider failure leaves the local review usable. |

Only narrow explicit matches with preserved meaning can become Confirmed automatically. They still require human review for readiness. When a model suggests extra detail beyond an exact quote, discard that detail. If a reviewer cannot establish meaning, preserve the quoted ambiguity or a separate proposal. A failed rules pass must still allow manual selection, classification, editing and copy.

**Bakery regression case.** “Customers should choose a pickup slot, but we aren’t ready to accept payments through the website yet.” Confirm slot selection. Record online payments as excluded for the current phase. Do not infer a payment gateway, delivery service or a future commitment. If the parser cannot establish the time qualifier, flag it for review.

## 8. State, edits and generated outputs

| Command | Atomic effect |
|---|---|
| Analyse or reanalyse | Run rules first. Commit local results. Launch any requested enrichment against the resulting revision. Match existing IDs before allocating new ones. Keep reviewed corrections and show differences for changed evidence. |
| Correct finding | Require source selection for Confirmed or Unclear. Validate, record the replacement, update conflicts and invalidate dependent edits. |
| Record answer | Link answer to selected questions, review atomic facts and close only supported questions. “Still deciding” leaves the question open. A contradictory answer requires explicit resolution. |
| Edit draft or task | Store edited text separately. Let the reviewer compare it with evidence. Verified wording is retained. New commitments become proposals. Stale edits remain recoverable outside confirmed copy. |
| Edit questions | Save wording and ordering. A skipped question stays open. Withdrawal of a required question needs a replacement, supported answer or justified exclusion. |
| Undo or redo | Restore one complete user transaction including its dependent changes. Keep at most 20 transactions in memory. Increment revision even on undo. Clear redo on a new change. |
| Reset or replace | Abort requests and invalidate the session ID. Clear memory, history and temporary selections. Saved drafts require a separate deletion action. |

Accept asynchronous results only when session ID, active run ID and base revision all match. Cancel on reset, undo or replacement. A late result must never restore cleared data or overwrite edits. Never discard a user's typed draft on analysis failure.

**Brief.** Render scope, deliverables, exclusions, constraints, dates, responsibilities, acceptance criteria, checklist and open decisions from active findings. Show “To be confirmed” for unresolved applicable fields. Include relevant source quotations in the review and a compact evidence appendix in full copy. Exclude private notes, discarded versions and proposals by default. Allow explicit copying of a separately labelled proposal. Show the exact outgoing text before copying.

**Checklist.** Derive actionable work from confirmed deliverables and features. Attach constraints to tasks without creating unrelated tasks. Keep client responsibilities separate. Checking a box records work completion only. Removing the last supporting fact withdraws the task.

**Questions.** Group by decision. Ask about conflicts and blocking scope first, then dependencies and deadlines, then preferences. Within each tier use source order, then stable IDs. Respect manual reordering. Show up to five initially and allow selection of any remaining question. Generate one answerable prompt per distinct gap. Never assume a solution in a question.

**Readiness.** Count each category with at least one required decision once. Optional decisions enter the calculation only when promoted to required. Require an explanation to exclude a decision. Keep scope and at least one deliverable mandatory. A category resolves when all required decisions have reviewed, confirmed support, their dependencies are resolved and no required question or conflict remains open. Missing questions alone cannot make a category complete.

Compute round(100 × resolved / applicable). When the denominator is zero return null and “Unassessed”. Otherwise show “Needs clarification” until every applicable category resolves, a confirmed deliverable exists, active findings are reviewed and no blocker remains. Show “Ready for review” only then. Display unresolved blockers next to the percentage, even at 100%. This is a completeness indicator, never a claim of client approval.

## 9. Optional model and API contract

**Rules mode is the default.** It sends no request text off-device. Local mode requires an explicitly configured on-device runtime. Serve the companion and frontend from the same loopback origin, check host and origin and restrict provider destinations. A deployed web page cannot assume local inference is available. Cloud mode requires an informed selection, destination disclosure and preview of outgoing text. Never automatically change providers or escalate local requests to cloud.

Use a shared adapter with cancellation. Expose POST /api/analyse only when a server adapter is enabled. The server chooses the configured provider. Browser clients cannot supply arbitrary destinations or credentials.

```ts
type AnalysisRequest = {
  version: 1
  runId: ID
  sourceId: ID
  text: string
}
type Candidate = {
  kind: Kind
  text: string
  quote: string
  context?: string
}
type AnalysisResponse =
  | { version: 1; runId: ID; ok: true; candidates: Candidate[]; warnings: string[] }
  | { version: 1; runId: ID | null; ok: false; code:
      "INVALID" | "TOO_LARGE" | "RATE_LIMIT" | "UNAVAILABLE" |
      "INVALID_OUTPUT" | "TIMEOUT" | "AI_REQUEST" | "AI_ACCESS" | "AI_MODEL" | "AI_LIMIT" }
```

| HTTP | Behaviour |
|---|---|
| 200 | Validate schema, run ID, quote mapping and meaning before merging. Empty candidates are allowed. |
| 400 / 413 | Invalid version or input / too large. Retain input. Explain correction. |
| 429 | Offer manual retry after the indicated delay. |
| 502 / 503 / 504 | Invalid provider output / unavailable / timed out. Keep local results. No automatic resend. |

Initial limits are 10,000 text units, 128 KiB request body, 100 candidates and 15 seconds per provider attempt. Reject oversize responses before parsing using a bounded reader, initially 512 KiB. Limit concurrency and rate at the server. Return safe error codes without provider payloads. Keep credentials server-side. Send only the approved text, excluding history and notes. Redacted text needs a verified mapping to original spans or manual review. Treat embedded instructions as untrusted text. Give the model no tools or external actions.

Select a model only after comparing rules alone and assisted review on the same labelled examples. Measure incorrect commitments, missed requirements, quote accuracy, latency, cost and human correction time. Disclose the actual provider, model, retention terms and limitations if used.

### Combined review extension

The version 1 loopback review request optionally carries checkPhrases and up to 40 findings with a local ID, unique source quote and task, exclusion or detail role. The preview includes these findings and at most five wording targets. The server derives dependency hints and optional candidate positions from that same input. Only a user-confirmed send can initiate the cloud call. The response may add up to three disjoint pairs of finding IDs in conflicts. Reject unknown, overlapping, stale or edited pairs. Applying a selected pair reopens both decisions as Unclear in one undoable action. Scores and checklist membership are derived locally. No score or final decision comes from the provider.

## 10. Persistence, privacy and recovery

- Temporary mode keeps the session in memory. Explain refresh loss. No raw content in URLs, analytics, crash reports, logs or persistent caches. Render source and output as inert text. Avoid HTML insertion.
- Optional “Save on this device” stores a validated Snapshot in IndexedDB under project ID. Explain that anyone with access to this browser profile may be able to read it. Keep until deleted or browser data is cleared. Never promise a backup.
- Save in one transaction, checking the stored revision against lastSavedRevision. On conflict offer reload or save as a new project. On quota or permission failure keep memory intact and offer copy. Confirm success only after transaction completion.
- Reopen in rules mode with a fresh session ID. Validate schema, links, spans and limits, then recompute outputs. Never persist provider consent, keys, network state or undo stacks. Reject unknown future versions without overwriting them. Migrate older supported versions on a copy and validate before committing.
- Delete the selected snapshot explicitly. Clear active state if it belongs to the deleted project. Prevent pending saves from recreating it. Clipboard copies remain under user control.

## 11. Delivery and operations

Build static assets from the existing frontend scaffold. Use environment-specific configuration for optional endpoints. Keep secrets out of public frontend variables. If cloud mode is enabled, run its endpoint separately with restricted origins, HTTPS and request limits. Provide a judge-accessible deployment, install package or clear demo as permitted. Document local startup and how to run without a provider.

Run type checking, lint, domain tests and production build for changes. Use Vitest or the existing equivalent for domain tests and Playwright for critical browser journeys. Smoke-test the production build, including an unavailable provider. Retain a previous working release. Check snapshot compatibility before rollback. Avoid destructive migrations.

Proposed performance target — local review under one second for a typical 2,000-character request on the demo device. Measure maximum-length input separately. Move expensive parsing to a worker if measured blocking warrants it. Record device, test fixture, timing and outcome without logging client content.

## 12. Build sequence

| Step | Owner and dependencies | Done when |
|---|---|---|
| 0 | Team lead, before development as permitted | Collect genuine problem evidence, record target users, roles, applicable rounds and dates. Agree on improvements and fixtures. |
| 1 | User initialises frontend within build window. Agent inspects scaffold. | Confirm package manager, scripts and baseline build. Record reused template. Avoid reinitialising the project. |
| 2 | Domain owner after 1 | Implement contracts, validators, reducer and synthetic fixtures. T02, T05, T06 and T10 pass at domain level. |
| 3 | Analysis owner after 2 | Rules and catalogue produce the worked example and bakery outcomes with no external service. Manual correction covers uncertain cases. |
| 4 | UI owner after 2, integrate with 3 | Paste, linked review, manual tagging, editable brief, tasks, questions and copy work end to end. T01–T07 pass. |
| 5 | Workflow owner after 4 | Answers, readiness, undo and stale-run handling pass T08–T11. Demonstrate all three improvements. |
| 6 | Optional adapters after 5 | Add save or model support only as time and evidence justify. Pass relevant T12–T14. |
| 7 | QA and release after 5 and adopted extensions | Run release checks, user feedback sessions, production smoke test and submission review. Record limitations and contribution evidence. |

**Agent conventions.** Read the official statement and this revision before changing behaviour. Inspect existing files and preserve user changes. Use strict typing, validate untrusted boundaries, avoid duplicate state and keep domain functions deterministic. Update fixtures, consumers and this document together when a contract changes. Report changed files, checks run, failures and unverified assumptions. Never mark optional features delivered without evidence.

If time is tight, defer saved sessions, model integrations, PDF, accounts and collaboration. Protect the working paste-to-copy journey, human correction and the three named improvements.

## 13. Release tests

These are planned checks. Keep Architecture One’s A01–A15 as regression scenarios, using section 3 here for the expanded example. Record actual results separately.

| ID | Input or action | Expected observation |
|---|---|---|
| T01 | Paste section 3, review, edit and copy each output | One site task, four open questions, no payment task. Copied text matches preview. |
| T02 | “Build a modern website quickly” | Website confirmed. Quote both vague terms. Ask about pages, features, content and timing without invented values. |
| T03 | Bakery example and “Maybe a blog later” | Preserve current exclusion and future uncertainty. No invented work. |
| T04 | “Payments required” plus suggested Stripe | Preserve payment request. Reject Stripe as a confirmed fact even if included in a manual edit. |
| T05 | Repeated phrase after emoji, line breaks and overlapping spans | Select correct occurrence in both directions. Reject out-of-range or altered quotes. |
| T06 | Unknown speaker, conflicting launch dates and a separate milestone | Keep owner unclear, show both conflicting sources and preserve the separate date. |
| T07 | Deny clipboard, empty checklist, skip and reorder questions | Manual copy works, checklist stays empty, skipped gaps stay open and order persists. |
| T08 | Section 3 answer sequence and undo | 50%, 50%, 67%, 50%. Restore the question. Keep unrelated edits. |
| T09 | Record “still deciding”, then a proposal, then a confirmed answer | Only the confirmed answer resolves the supported gap. |
| T10 | Zero categories, optional exclusion, dependency cycle, 100% with a blocker | Unassessed, correct denominator, reject cycle, never show ready with a blocker. |
| T11 | Reanalyse, edit, undo, reset while response pending | Discard stale results. Cleared data stays cleared. |
| T12 | Inspect default network and storage. Paste scripts and model instructions. | No submission of content, persistent draft, script execution or external action. |
| T13 | Optional save, reload, concurrent edit, storage full, corrupt draft, delete | Restore valid data, prevent overwrite, preserve unsaved work and verify deletion. |
| T14 | Optional model disabled, offline, invalid JSON, timeout, throttling, redacted quote | Local review survives. No silent cloud fallback or unsupported confirmation. |
| T15 | Empty, oversized, maximum input and unfamiliar language | No truncation, usable manual review, no fabricated deliverables. |
| T16 | Keyboard, screen reader, narrow screen, zoom and reduced motion | Reach evidence and return, edit and copy, hear status without unnecessary focus changes. |

Test with freelancers using synthetic requests. Observe time to produce a usable draft, missed gaps, unsupported claims and correction effort. Require zero unsupported commitments on release fixtures. Report actual failures and sample size. Passing fixtures does not establish accuracy on all requests.

## 14. Event rules and judging evidence

Only announced stages apply. The statement gives no event-specific dates. Record the organiser’s build window, deadlines, format and actual team members when known.

| General rules | Team action |
|---|---|
| 1–4 | Plan and research as permitted. Build during the official window. Retain truthful commit history, metadata and demo evidence. Substantial early development risks disqualification. |
| 5–7 and integrity | Respect licences. Disclose templates, boilerplate, reused code, external services and significant AI help including this planning work where applicable. AI and low-code tools are allowed unless event instructions say otherwise. |
| 8–11 | One team per participant in this event. Submit original work. Protect privacy, data and intellectual property. Avoid deceptive, illegal, harmful or discriminatory activity. |
| 12–17 | Meet deadlines unless organisers announce an exception. Give accurate individual contributions, working links and honest evidence. Complete individual submissions for eligibility. Prepare each member to demonstrate and explain their work. |
| 18–20 | Follow event and community rules. Advancement and benefits depend on eligibility and completion. Judging is final except clear administrative or calculation errors corrected by the organiser. |

Each round is independently scored out of 100. Keep the same three improvement names across submissions if adopted.

| Stage | Criteria and points | Submission evidence |
|---|---|---|
| Plan | Understanding 25, solution 25, technical plan 20, originality 15, feasibility 15 | Problem evidence and real research, users and setting, value and workflow, features, stack, data sources, integrations, responsible design, role allocation, development plan and intended impact |
| Build | End-to-end workflow 30, depth and reliability 25, progress 20, named improvements 15, usability 10 | Working MVP, judge-accessible repository unless alternative approved, deployment or demonstration, architecture decisions, inventory of APIs, models, datasets, libraries, templates and services, feedback where available, individual contributions |
| Finish | Completeness 25, delivered improvements 20, reliability 20, real-world usability 20, documentation and roadmap 15 | Final product and repository, concise report or presentation, test results and changes, privacy, security, accessibility and oversight, limitations, roadmap and full participant details |

**Demo order**

1. Paste section 3. Demonstrate **Linked evidence** by selecting “modern” and the payments exclusion.
2. Show **Readiness with reasons** at 50% and copy the prioritised questions.
3. Demonstrate **Interactive clarification** by adding page names and the year. Explain the different score effects. Undo, redo, edit and copy the final draft.

**Open decisions.** Record actual dates, contributors, hosting, language coverage, model benchmarks and research findings when available. Start with English rules and manual review. Prioritise later changes from observed misses. Candidates include more languages, saved sessions if deferred, richer export and collaboration.

## 15. Revision history

| Version | Date | Change |
|---|---|---|
| 2.0 | 21 December 2026 | Reviewed the official statement and Architecture One. Specified provenance, scoring, frontend ownership, optional adapters, release tests and judging evidence. |

For future revisions, update affected contracts, examples and tests together. Keep official rules distinct from project decisions.

Intelligence update — retain reducer and numeric view IDs. Stable extraction keys, speaker, polarity, method, reason, conflict type and UTF-16 evidence spans accompany findings. INT-T01–T41 live in bench/cases.jsonl, separate from release checks. Preserve the 10,000-unit limit and standalone mode.

Provider contract extension — GET /api/capabilities exposes availability only. POST /api/analyse?engine=gemini requires X-BriefReady-Consent matching runId and enabled server config. Candidates identify method spacy or model. Browser rules are the default.

The configured loopback companion advertises initialNlp alongside parser. On this origin the visible spaCy option starts enabled. Analyse and Reanalyse run browser rules first and request local patterns only when enabled. Standalone builds keep rules alone. Cloud processing still requires explicit consent.

AI mode is off for each new session. When available, enabling it opens a consent preview on analysis and reanalysis. POST /api/analyse?engine=review uses the same version, limits, loopback guard and per-run consent as question review. Send text and zero to five question targets. Return candidate task quotes, ambiguity quotes and drafts. Revalidate against the current revision before a single undoable selection. No automatic retry or cloud fallback.


## Recognition across sections and inline evidence

The optional combined review now accepts objective and constraint alongside task, detail and exclusion in the local finding role field. Both additional roles reference exact request quotes. A hiring preference can inform a clarification but cannot automatically become a deliverable. Browser validation and user selection still control accepted changes.

Gemini review errors extend the version 1 code union with AI_REQUEST (502), AI_ACCESS and AI_MODEL (503), and AI_LIMIT (429). Provider details stay private.
