import { reviewMessage } from "./aiErrors";
import { useRef, useEffect, useState } from "react";
import type { Item } from "./analysis";
import thoughtfulRobotGif from "../gif/Thoughtful tiny robot mascot.gif";
import { scanOutgoingText } from "./aiSecurity";
import { SecurityCheck, useSecurityPreview } from "./SecurityCheck";
import { DialogHeader, closeOnBackdrop } from "./dialog";
import { targetsFor } from "./refine";
import {
  reviewInput,
  requestReview,
  applyReview,
  type Choice,
} from "./cloudReview";

function choiceKey(choice: Choice) {
  if (choice.kind === "question")
    return "q:" + choice.proposal.target.id + ":" + choice.proposal.wording;
  if (choice.kind === "conflict")
    return "c:" + choice.first + ":" + choice.second;
  return choice.kind + ":" + choice.quote;
}

function isApplied(choice: Choice, rows: Item[]) {
  if (choice.kind === "conflict")
    return rows.some(
      (r) =>
        (r.id === choice.first || r.id === choice.second) &&
        r.conflict === "review-" + choice.first + "-" + choice.second,
    );
  if (choice.kind === "question")
    return choice.proposal.target.id === -1
      ? rows.some((r) => r.question === choice.proposal.wording)
      : !rows.some(
          (r) =>
            r.id === choice.proposal.target.id &&
            r.status !== "Confirmed" &&
            !r.skip &&
            r.question === choice.proposal.target.options[0],
        );
  const status = choice.kind === "task" ? "Confirmed" : "Unclear";
  return rows.some(
    (r) => r.quote === choice.quote && r.status === status && !r.optional,
  );
}

export function AiReview({
  source,
  checkPhrases,
  rows,
  preview,
  close,
  save,
  onPending,
}: {
  source: string;
  checkPhrases: boolean;
  rows: Item[];
  preview: boolean;
  close: () => void;
  save: (next: Item[]) => void;
  onPending?: (count: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<AbortController | null>(null);
  const [choices, set] = useState<Choice[]>([]);
  const [selected, select] = useState<string[]>([]);
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const [mask, setMask] = useState(true);
  const [acknowledged, setAcknowledged] = useState(false);
  const targets = targetsFor(rows);
  const security = useSecurityPreview(source, mask, acknowledged);
  const safeTargets =
    security.hits.length && mask
      ? targets.filter((t) => !scanOutgoingText(t.options[0] ?? "").length)
      : targets;
  const visible = choices.filter((c) => !isApplied(c, rows));
  useEffect(() => {
    onPending?.(visible.length);
  }, [visible.length, onPending]);
  useEffect(() => {
    if (preview && !dialog.current?.open) dialog.current?.showModal();
  }, [preview]);
  useEffect(() => () => active.current?.abort(), []);
  async function run() {
    if (active.current || !dialog.current?.open) return;
    dialog.current.close();
    const client = new AbortController();
    active.current = client;
    const timer = setTimeout(() => client.abort(), 24000);
    wait(true);
    say("Checking the request with Gemini…");
    set([]);
    select([]);
    try {
      const results = await requestReview(
        source,
        safeTargets,
        rows,
        client.signal,
        checkPhrases,
        security.outgoingText,
      );
      if (client.signal.aborted) throw Error();
      set(results);
      say(
        results.length
          ? "Check each Gemini suggestion against the client request, then apply it to Findings, Questions, and Brief."
          : "No additional suggestions passed the evidence checks.",
      );
    } catch (error) {
      const reason = client.signal.aborted
        ? "Review cancelled or timed out."
        : reviewMessage(error);
      say(`${reason} Your local results are unchanged.`);
    } finally {
      active.current = null;
      clearTimeout(timer);
      wait(false);
    }
  }
  const picked = visible.filter((c) => selected.includes(choiceKey(c)));
  const counts = {
    tasks: visible.filter((c) => c.kind === "task").length,
    unclear: visible.filter((c) => c.kind === "ambiguity").length,
    questions: visible.filter((c) => c.kind === "question").length,
    conflicts: visible.filter((c) => c.kind === "conflict").length,
  };
  return (
    <section className="aiReview" id="ai-review-panel">
      <div className="line">
        <strong>AI mode · Gemini</strong>
        {busy ? (
          <button type="button" onClick={() => active.current?.abort()}>
            Cancel AI review
          </button>
        ) : (
          <button
            type="button"
            className="outline"
            onClick={() => dialog.current?.showModal()}
          >
            Preview AI review
          </button>
        )}
      </div>
      <dialog
        className="answerDialog"
        aria-label="AI review preview"
        ref={dialog}
        onClick={(e) => closeOnBackdrop(e, () => dialog.current?.close())}
        onClose={close}
      >
        <DialogHeader
          title="Review with Google Gemini?"
          onClose={() => dialog.current?.close()}
        />
        <p>
          Gemini checks for missed tasks, ambiguity, missing decisions and
          conflicts. Google receives the request, quoted findings and question
          options below, plus grammatical tags and positions
          {checkPhrases ? " of possible tasks from spaCy" : ""}. You decide what
          to apply. Readiness stays local. Use anonymised data. Unpaid services
          may use submissions for training and human review.
        </p>
        <SecurityCheck
          hitsCount={security.hits.length}
          summary={security.summary}
          hasHighRisk={security.hasHighRisk}
          mask={mask}
          setMask={setMask}
          acknowledged={acknowledged}
          setAcknowledged={setAcknowledged}
        />
        <textarea
          aria-label="AI review data"
          readOnly
          rows={7}
          value={JSON.stringify(
            reviewInput(
              security.outgoingText,
              safeTargets,
              rows,
              checkPhrases,
            ),
            null,
            2,
          )}
        />
        <div className="answerButtons">
          <button type="button" onClick={() => dialog.current?.close()}>
            Continue locally
          </button>
          <button
            type="button"
            className="primary"
            disabled={!security.canSend}
            onClick={run}
          >
            Send once to Google
          </button>
        </div>
      </dialog>
      {message && (
        <div className="aiStatusRow">
          {busy && (
            <img
              src={thoughtfulRobotGif}
              alt=""
              className="mascotGif mascotThinking"
            />
          )}
          <small role="status" className="aiStatus">
            {message}
          </small>
        </div>
      )}
      {visible.length > 0 && (
        <div className="aiSummaryBadges">
          {counts.tasks > 0 && (
            <span className="aiTag">{counts.tasks} missed tasks</span>
          )}
          {counts.unclear > 0 && (
            <span className="aiTag">{counts.unclear} unclear wording</span>
          )}
          {counts.questions > 0 && (
            <span className="aiTag">{counts.questions} questions</span>
          )}
          {counts.conflicts > 0 && (
            <span className="aiTag">{counts.conflicts} conflicts</span>
          )}
        </div>
      )}
      {visible.map((choice) => {
        const key = choiceKey(choice);
        return (
          <label key={key} className="aiChoice">
            <input
              type="checkbox"
              checked={selected.includes(key)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...selected, key]
                    : selected.filter((n) => n !== key),
                )
              }
            />
            <span>
              {choice.kind === "question" ? (
                <>
                  Question · {choice.proposal.target.topic} ·{" "}
                  {choice.proposal.wording}
                  <br />
                  <small>Source · “{choice.proposal.evidence}”</small>
                </>
              ) : choice.kind === "conflict" ? (
                <>
                  Flag possible conflict · “{choice.quote}” and “{choice.other}”
                  <br />
                  <small>
                    Reopen both findings for clarification and remove their
                    tasks from the checklist until resolved.
                  </small>
                </>
              ) : (
                <>
                  {choice.kind === "task"
                    ? "Confirm as task"
                    : "Flag as unclear"}{" "}
                  · “{choice.quote}”
                </>
              )}
            </span>
          </label>
        );
      })}
      {!!visible.length && (
        <div className="line aiActions">
          <button
            type="button"
            className="outline"
            onClick={() =>
              select(
                picked.length === visible.length
                  ? []
                  : visible.map((c) => choiceKey(c)),
              )
            }
          >
            {picked.length === visible.length ? "Clear selection" : "Select all"}
          </button>
          <button
            type="button"
            className="primary"
            disabled={!picked.length}
            onClick={() => {
              const count = picked.length;
              save(applyReview(source, rows, picked));
              select([]);
              say(
                `Applied ${count} Gemini suggestion${count === 1 ? "" : "s"} — visible below in Findings, Client request, Questions, and Brief.`,
              );
            }}
          >
            Apply selected suggestions
          </button>
          <button
            type="button"
            onClick={() => {
              set([]);
              select([]);
              say("");
            }}
          >
            Dismiss
          </button>
        </div>
      )}
    </section>
  );
}
