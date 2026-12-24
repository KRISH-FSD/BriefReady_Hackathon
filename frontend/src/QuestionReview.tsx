import { reviewMessage } from "./aiErrors";
import { applyQuestions } from "./drafts.ts";
import { useRef, useState, useEffect } from "react";
import type { Item } from "./analysis";
import { scanOutgoingText } from "./aiSecurity";
import { SecurityCheck, useSecurityPreview } from "./SecurityCheck";
import { DialogHeader, closeOnBackdrop } from "./dialog";
import { refine, targetsFor, type Proposal, type Target } from "./refine";
import thoughtfulRobotGif from "../gif/Thoughtful tiny robot mascot.gif";

export function QuestionReview({
  cloud,
  source,
  rows,
  apply,
}: {
  cloud: boolean;
  source: string;
  rows: Item[];
  apply: (rows: Item[]) => void;
}) {
  const targets = targetsFor(rows);
  if (!targets.length) return null;
  return (
    <ReviewOptions
      key={source}
      source={source}
      targets={targets}
      cloud={cloud}
      rows={rows}
      save={(chosen) => apply(applyQuestions(rows, chosen))}
    />
  );
}

function ReviewOptions({
  rows,
  targets,
  source,
  cloud,
  save,
}: {
  rows: Item[];
  targets: Target[];
  source: string;
  cloud: boolean;
  save: (p: Proposal[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, say] = useState("");
  const [proposals, set] = useState<Proposal[]>([]);
  const [selected, select] = useState<number[]>([]);
  const [mask, setMask] = useState(true);
  const [acknowledged, setAcknowledged] = useState(false);
  const security = useSecurityPreview(source, mask, acknowledged);
  const safeTargets =
    security.hits.length && mask
      ? targets.filter((t) => !scanOutgoingText(t.options[0] ?? "").length)
      : targets;
  useEffect(() => () => active.current?.abort(), []);
  async function run() {
    if (!cloud) return;
    dialog.current?.close();
    const client = new AbortController();
    active.current = client;
    const timeout = setTimeout(() => client.abort(), 18000);
    setBusy(true);
    say("Reviewing questions with Gemini…");
    set([]);
    select([]);
    try {
      const suggestions = await refine(
        source,
        safeTargets,
        client.signal,
        rows,
        security.outgoingText,
      );
      if (client.signal.aborted) throw Error();
      set(suggestions);
      say(
        suggestions.length
          ? "Check each Gemini draft against the source before applying it."
          : "No new wording passed the review checks.",
      );
    } catch (error) {
      const reason = client.signal.aborted
        ? "Review cancelled or timed out."
        : reviewMessage(error);
      say(`${reason} Your questions are unchanged.`);
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }
  const visibleProposals = proposals.filter(({ target, wording }) =>
    target.id === -1
      ? !rows.some((r) => r.question === wording)
      : rows.some(
          (r) =>
            r.id === target.id &&
            r.status !== "Confirmed" &&
            !r.skip &&
            r.question === target.options[0],
        ),
  );
  const showingCompare =
    visibleProposals.length > 0 &&
    visibleProposals.every((p) => p.reason === "Browser suggestion");
  return (
    <div className="questionReview">
      <div className="line">
        <button
          className="outline"
          aria-expanded={showingCompare}
          disabled={busy}
          onClick={() => {
            select([]);
            if (showingCompare) {
              say("");
              set([]);
              return;
            }
            say("Alternative wording · Choose the changes to apply.");
            set(
              targets.map((target) => ({
                target,
                wording: target.options[1],
                reason: "Browser suggestion",
              })),
            );
          }}
        >
          Compare wording
        </button>
        {cloud && !busy && (
          <button
            className="outline"
            onClick={() => dialog.current?.showModal()}
          >
            Preview Gemini review
          </button>
        )}
        {busy && (
          <button onClick={() => active.current?.abort()}>Cancel review</button>
        )}
      </div>
      {cloud && (
        <dialog
          ref={dialog}
          className="answerDialog"
          aria-label="Review questions with Gemini"
          onClick={(e) => closeOnBackdrop(e, () => dialog.current?.close())}
        >
          <DialogHeader
            title="Improve questions with Google Gemini?"
            onClose={() => dialog.current?.close()}
          />
          <p>
            Gemini can write new questions or propose a missing topic. Check
            each draft against the request before applying it.
          </p>
          <p>
            Google receives the request and wording choices below, plus
            grammatical tags and token positions from spaCy. Unpaid services may
            use data for training and human review. Use anonymised text only.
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
            aria-label="Gemini question data"
            readOnly
            rows={9}
            value={JSON.stringify(
              { text: security.outgoingText, targets: safeTargets },
              null,
              2,
            )}
          />
          <div className="answerButtons">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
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
      )}
      {message && (
        <div className="aiStatusRow">
          {busy && (
            <img
              src={thoughtfulRobotGif}
              alt=""
              className="mascotGif mascotThinking"
            />
          )}
          <p role="status">{message}</p>
        </div>
      )}
      {visibleProposals.map(({ target, wording, reason, evidence }) => (
        <article key={target.id}>
          <strong>{target.topic}</strong> · {reason}
          {target.id === -1 ? (
            <p>New question · Adds an unresolved decision</p>
          ) : (
            <p>Current · {target.options[0]}</p>
          )}
          {evidence && <p>Source · “{evidence}”</p>}
          <label>
            <input
              type="checkbox"
              checked={selected.includes(target.id)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...selected, target.id]
                    : selected.filter((id) => id !== target.id),
                )
              }
            />{" "}
            {wording}
          </label>
        </article>
      ))}
      {!!visibleProposals.length && (
        <div className="line">
          <button
            className="primary"
            disabled={!selected.length}
            onClick={() => {
              const chosen = visibleProposals.filter((p) =>
                selected.includes(p.target.id),
              );
              save(chosen);
              set(visibleProposals.filter((p) => !selected.includes(p.target.id)));
              select([]);
            }}
          >
            Apply selected wording
          </button>
          <button
            onClick={() => {
              set([]);
              say("");
            }}
          >
            Dismiss suggestions
          </button>
        </div>
      )}
    </div>
  );
}
