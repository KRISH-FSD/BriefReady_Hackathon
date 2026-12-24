import { citedWork } from "./outputs.ts";
import { riskReason } from "./context.ts";
import { DialogHeader, closeOnBackdrop } from "./dialog";
import {
  Check,
  CircleHelp,
  CircleMinus,
  ChevronRight,
  Plus,
  FileText,
} from "lucide-react";
import { useRef, useState } from "react";
import { applicableCategories, categories, type Item } from "./analysis";
import celebrateRobotGif from "../gif/Tiny robot celebrates with a bounce.gif";

export function Readiness({
  closed,
  excluded = {},
  onToggleNA,
  go,
}: {
  closed: string[];
  excluded?: Record<string, string>;
  onToggleNA?: (category: string, reason?: string) => void;
  go: (category: string) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const applicable = applicableCategories(excluded);
  const percent = applicable.length
    ? Math.round((100 * closed.length) / applicable.length)
    : 0;
  return (
    <section className="panel readiness">
      <button
        type="button"
        className="readinessTrigger"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <div className="score" aria-live="polite">
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(var(--accent) " + percent + "%, var(--wash) 0)",
            }}
          >
            <b>{percent}%</b>
          </div>
          <div>
            <h3>Project readiness</h3>
            <p>
              {closed.length} of {applicable.length} resolved
            </p>
            <span className="readinessHint">
              View categories <ChevronRight aria-hidden="true" />
            </span>
          </div>
          {percent === 100 && (
            <img
              src={celebrateRobotGif}
              alt=""
              className="mascotGif mascotCelebrate"
            />
          )}
        </div>
      </button>
      <dialog
        ref={dialog}
        className="answerDialog readinessDialog"
        aria-labelledby="readinessTitle"
        onClick={(e) => closeOnBackdrop(e, () => dialog.current?.close())}
      >
        <DialogHeader
          title="Project readiness"
          titleId="readinessTitle"
          onClose={() => dialog.current?.close()}
        />
        <p className="readinessSummary">
          {percent}% ready · {closed.length} of {applicable.length} applicable
          categories resolved
        </p>
        {categories.map((c) => {
          const na = c !== "Scope" && !!excluded[c]?.trim();
          const ok = !na && closed.includes(c);
          return (
            <div key={c} className="categoryBlock">
              <div className="categoryRow">
                <button
                  type="button"
                  onClick={() => {
                    dialog.current?.close();
                    go(c);
                  }}
                  className="category"
                >
                  {c}
                  <span
                    className={na ? "Missing" : ok ? "Confirmed" : "Unclear"}
                  >
                    {na ? (
                      <CircleMinus />
                    ) : ok ? (
                      <Check />
                    ) : (
                      <CircleHelp />
                    )}
                    {na ? "N/A" : ok ? "Resolved" : "Open"}
                  </span>
                </button>
                {onToggleNA && c !== "Scope" && (
                  <button
                    type="button"
                    className="naToggle"
                    aria-label={
                      na ? `Restore ${c}` : `Mark ${c} not applicable`
                    }
                    onClick={() => {
                      if (na) {
                        onToggleNA(c);
                        if (editing === c) setEditing(null);
                      } else {
                        setEditing(editing === c ? null : c);
                        setReason("");
                      }
                    }}
                  >
                    {na ? "Restore" : "N/A"}
                  </button>
                )}
              </div>
              {na && (
                <small className="naReason">Excluded — {excluded[c]}</small>
              )}
              {editing === c && onToggleNA && (
                <form
                  className="naForm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reason.trim()) return;
                    onToggleNA(c, reason.trim());
                    setEditing(null);
                    setReason("");
                  }}
                >
                  <input
                    required
                    aria-label={`Reason ${c} is not applicable`}
                    placeholder="Why is this not applicable?"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                  <div className="naActions">
                    <button type="submit" className="outline">
                      Confirm N/A
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null);
                        setReason("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </dialog>
    </section>
  );
}
export function Findings({
  rows,
  focus,
  filter,
  setFilter,
  showSource,
  change,
  remove,
  ask,
  adding: controlledAdding,
  setAdding: setControlledAdding,
  ai = false,
  pendingAi = 0,
  onEnableAi,
  children,
}: {
  rows: Item[];
  focus: number;
  filter: string;
  setFilter: (s: string) => void;
  showSource: (id: number) => void;
  change: (i: Item) => void;
  remove: (id: number) => void;
  ask: (id: number) => void;
  adding?: boolean;
  setAdding?: (v: boolean) => void;
  ai?: boolean;
  pendingAi?: number;
  onEnableAi?: () => void;
  children: React.ReactNode;
}) {
  const [localAdding, setLocalAdding] = useState(false);
  const adding = controlledAdding ?? localAdding;
  const add = setControlledAdding ?? setLocalAdding;
  const statuses = ["All", "Confirmed", "Unclear", "Missing"];
  const visible = rows.filter((i) => filter === "All" || i.status === filter);
  const aiCount = rows.filter((i) => i.method === "model").length;
  const nlpCount = rows.filter((i) => i.method === "spacy").length;
  return (
    <>
      <div className="line">
        <h2>Findings</h2>
        <button
          type="button"
          className="primary"
          aria-expanded={adding}
          onClick={() => add(!adding)}
        >
          <Plus />
          {adding ? "Close" : "Add finding"}
        </button>
      </div>
      {(ai || aiCount > 0 || nlpCount > 0 || onEnableAi) && (
        <div className="hybridStrip">
          <small>Active detection:</small>
          <span className="questionCat">
            Rules ({rows.filter((i) => i.method === "rules" || !i.method).length})
          </span>
          {nlpCount > 0 && <span className="nlpTag">spaCy ({nlpCount})</span>}
          {ai || aiCount > 0 ? (
            <span className="aiTag">
              Gemini AI ({aiCount}
              {pendingAi > 0 ? ` · ${pendingAi} pending` : ""})
            </span>
          ) : onEnableAi ? (
            <button
              type="button"
              className="outline"
              style={{ padding: "2px 9px", fontSize: "12px", borderRadius: "999px" }}
              onClick={onEnableAi}
            >
              Run Gemini AI
            </button>
          ) : (
            <span className="questionCat">Gemini AI (Off)</span>
          )}
        </div>
      )}
      {adding && <div className="adding">{children}</div>}
      <div className="filters" aria-label="Filter findings">
        {statuses.map((s) => (
          <button
            type="button"
            key={s}
            data-status={s}
            aria-pressed={filter === s}
            onClick={() => setFilter(s)}
          >
            {s}{" "}
            <b>
              {s === "All"
                ? rows.length
                : rows.filter((i) => i.status === s).length}
            </b>
          </button>
        ))}
      </div>
      {!visible.length && <p>No findings in this view.</p>}
      {visible.map((i) => {
        const Icon =
          i.status === "Confirmed"
            ? Check
            : i.status === "Unclear"
              ? CircleHelp
              : CircleMinus;
        return (
          <details
            key={i.id}
            className={"finding " + (i.id === focus ? "selected" : "")}
          >
            <summary id={"row" + i.id}>
              <span className={i.status}>
                <Icon />
              </span>
              <div>
                <b>
                  {i.label}
                  {i.method === "model" && (
                    <span className="aiTag">Gemini AI</span>
                  )}
                  {i.method === "spacy" && (
                    <span className="nlpTag">spaCy</span>
                  )}
                </b>
                <p>
                  {i.answer
                    ? "Client answer — " + i.answer
                    : i.status === "Confirmed"
                      ? citedWork(i)
                      : i.quote && !i.question.includes(i.quote)
                        ? "“" +
                          (i.quote.length > 36
                            ? i.quote.slice(0, 36) + "…"
                            : i.quote) +
                          "” · " +
                          i.question
                        : i.question}
                </p>
              </div>
              <small className={i.status}>{i.status}</small>
              <ChevronRight />
            </summary>
            {i.status !== "Confirmed" && <p>{riskReason(i)}</p>}
            <div className="actions">
              {i.related?.map(
                (id) =>
                  rows.some((row) => row.id === id) && (
                    <button key={id} onClick={() => showSource(id)}>
                      Related evidence ·{" "}
                      {rows.find((row) => row.id === id)?.label}
                    </button>
                  ),
              )}
              {i.quote && (
                <button className="evidence" onClick={() => showSource(i.id)}>
                  <FileText />
                  {citedWork(i)}
                </button>
              )}
              {i.status !== "Confirmed" && (
                <button aria-haspopup="dialog" onClick={() => ask(i.id)}>
                  Answer question
                </button>
              )}
              {i.status === "Confirmed" && (
                <button
                  onClick={() =>
                    change({
                      ...i,
                      status: i.quote ? "Unclear" : "Missing",
                      answer: undefined,
                      question:
                        i.question ||
                        "Could you clarify " + i.label.toLowerCase() + "?",
                    })
                  }
                >
                  Ask for clarification
                </button>
              )}
              {i.quote &&
                !i.conflict &&
                i.speaker === "client" &&
                i.label !== "Language review" &&
                i.status === "Unclear" && (
                  <button
                    onClick={() =>
                      change({ ...i, status: "Confirmed", answer: undefined })
                    }
                  >
                    Verify quote
                  </button>
                )}
              <button onClick={() => remove(i.id)}>Remove</button>
            </div>
          </details>
        );
      })}
    </>
  );
}
