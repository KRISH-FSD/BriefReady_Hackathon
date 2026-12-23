import { reviewMessage } from "./aiErrors";
import { useRef, useEffect, useState } from "react";
import type { Item } from "./analysis";
import { targetsFor } from "./refine";
import {
  reviewInput,
  requestReview,
  applyReview,
  type Choice,
} from "./cloudReview";

export function AiReview({
  source,
  checkPhrases,
  rows,
  preview,
  close,
  save,
}: {
  source: string;
  checkPhrases: boolean;
  rows: Item[];
  preview: boolean;
  close: () => void;
  save: (next: Item[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<AbortController | null>(null);
  const [choices, set] = useState<Choice[]>([]);
  const [selected, select] = useState<number[]>([]);
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const targets = targetsFor(rows);
  useEffect(() => {
    if (preview) dialog.current?.showModal();
  }, [preview]);
  useEffect(() => () => active.current?.abort(), []);
  async function run() {
    if (active.current || !dialog.current?.open) return;
    dialog.current.close();
    const client = new AbortController();
    active.current = client;
    const timer = setTimeout(() => client.abort(), 18000);
    wait(true);
    say("Checking the request with Gemini…");
    set([]);
    select([]);
    try {
      const results = await requestReview(
        source,
        targets,
        rows,
        client.signal,
        checkPhrases,
      );
      if (client.signal.aborted) throw Error();
      set(results);
      say(
        results.length
          ? "Check each suggestion against the original request. Only confirm work explicitly requested by the client."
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
  return (
    <section className="aiReview">
      <div className="line">
        <strong>AI mode · Gemini</strong>
        {busy ? (
          <button onClick={() => active.current?.abort()}>
            Cancel AI review
          </button>
        ) : (
          <button onClick={() => dialog.current?.showModal()}>
            Preview AI review
          </button>
        )}
      </div>
      <dialog
        className="answerDialog"
        aria-label="AI review preview"
        ref={dialog}
        onClose={close}
      >
        <h3>Review with Google Gemini?</h3>
        <p>
          Gemini checks for missed tasks, ambiguity, missing decisions and
          conflicts. Google receives the request, quoted findings and question
          options below, plus grammatical tags and positions
          {checkPhrases ? " of possible tasks from spaCy" : ""}. You decide what
          to apply. Readiness stays local. Use anonymised data. Unpaid services
          may use submissions for training and human review.
        </p>
        <textarea
          aria-label="AI review data"
          readOnly
          rows={7}
          value={JSON.stringify(
            reviewInput(source, targets, rows, checkPhrases),
            null,
            2,
          )}
        />
        <div className="line">
          <button onClick={() => dialog.current?.close()}>
            Continue locally
          </button>
          <button className="primary" onClick={run}>
            Send once to Google
          </button>
        </div>
      </dialog>
      <small role="status">{message}</small>
      {choices.map((choice, i) => (
        <label key={i}>
          <input
            type="checkbox"
            checked={selected.includes(i)}
            onChange={(e) =>
              select(
                e.target.checked
                  ? [...selected, i]
                  : selected.filter((n) => n !== i),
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
                  Reopen both findings for clarification and remove their tasks
                  from the checklist until resolved.
                </small>
              </>
            ) : (
              <>
                {choice.kind === "task" ? "Confirm as task" : "Flag as unclear"}{" "}
                · “{choice.quote}”
              </>
            )}
          </span>
        </label>
      ))}
      {!!choices.length && (
        <div className="line">
          <button
            className="primary"
            disabled={!selected.length}
            onClick={() =>
              save(
                applyReview(
                  source,
                  rows,
                  choices.filter((_, i) => selected.includes(i)),
                ),
              )
            }
          >
            Apply selected suggestions
          </button>
          <button
            onClick={() => {
              set([]);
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
