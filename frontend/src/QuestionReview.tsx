import { useRef, useState, useEffect } from "react";
import type { Item } from "./analysis";
import { refine, targetsFor, type Proposal, type Target } from "./refine";

export function QuestionReview({
  source,
  rows,
  apply,
}: {
  source: string;
  rows: Item[];
  apply: (rows: Item[]) => void;
}) {
  const [cloud, enable] = useState(false);
  useEffect(() => {
    if (!["localhost", "127.0.0.1"].includes(location.hostname)) return;
    const controller = new AbortController();
    fetch("/api/capabilities", { signal: controller.signal, redirect: "error" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => enable(d?.gemini === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const targets = targetsFor(rows);
  if (!targets.length) return null;
  return (
    <ReviewOptions
      key={JSON.stringify([source, rows])}
      source={source}
      targets={targets}
      cloud={cloud}
      save={(chosen) => {
        const byId = new Map(chosen.map((p) => [p.target.id, p]));
        apply(
          rows.map((i) => {
            const p = byId.get(i.id);
            return p && p.target.options[0] === i.question
              ? { ...i, question: p.wording }
              : i;
          }),
        );
      }}
    />
  );
}

function ReviewOptions({
  targets,
  source,
  cloud,
  save,
}: {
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
  useEffect(() => () => active.current?.abort(), []);
  async function run() {
    dialog.current?.close();
    const client = new AbortController();
    active.current = client;
    const timeout = setTimeout(() => client.abort(), 13000);
    setBusy(true);
    say("Reviewing questions with Gemini…");
    set([]);
    select([]);
    try {
      const suggestions = await refine(source, targets, client.signal);
      if (client.signal.aborted) throw Error();
      set(suggestions);
      say(
        suggestions.length
          ? "Gemini suggestions · Choose the changes to apply."
          : "Gemini suggested no changes.",
      );
    } catch {
      say(
        client.signal.aborted
          ? "Review cancelled or timed out. Your questions are unchanged."
          : "Gemini was unavailable or returned an invalid result. Your questions are unchanged.",
      );
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }
  return (
    <div className="questionReview">
      <div className="line">
        <button
          className="outline"
          disabled={busy}
          onClick={() => {
            select([]);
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
      <dialog
        ref={dialog}
        className="answerDialog"
        aria-label="Review questions with Gemini"
      >
        <h3>Review questions with Google Gemini?</h3>
        <p>
          Google receives the request and wording choices below, plus
          grammatical tags and token positions from spaCy. Unpaid services may
          use data for training and human review. Use anonymised text only.
        </p>
        <textarea
          aria-label="Gemini question data"
          readOnly
          rows={9}
          value={JSON.stringify({ text: source, targets }, null, 2)}
        />
        <button onClick={() => dialog.current?.close()}>Cancel</button>
        <button className="primary" onClick={run}>
          Send once to Google
        </button>
      </dialog>
      <p role="status">{message}</p>
      {proposals.map(({ target, wording, reason }) => (
        <article key={target.id}>
          <strong>{target.topic}</strong> · {reason}
          <p>Current · {target.options[0]}</p>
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
      {!!proposals.length && (
        <div className="line">
          <button
            className="primary"
            disabled={!selected.length}
            onClick={() =>
              save(proposals.filter((p) => selected.includes(p.target.id)))
            }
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
