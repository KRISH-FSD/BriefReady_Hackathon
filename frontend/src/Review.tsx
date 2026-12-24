import { citedWork } from "./outputs.ts";
import { AiReview } from "./AiReview";
import { QuestionReview } from "./QuestionReview";
import { eligibleQuote, riskReason } from "./context.ts";
import { DialogHeader, closeOnBackdrop } from "./dialog";
import { ClientReplies } from "./ClientReplies";
import { additional } from "./decisions.ts";
import { Findings, Readiness } from "./Dashboard";
import "./dashboard.css";
import { Pencil, FileText } from "lucide-react";
import {
  LocalReview,
  NlpSuggestions,
  type NlpCandidate,
} from "./LocalReview";
import { useState, useReducer, useRef, useLayoutEffect } from "react";
import {
  analyse,
  answer,
  applicableCategories,
  resolved,
  type Item,
} from "./analysis";
import { Undo2, Redo2, Copy, ArrowUp, ArrowDown, Sparkles } from "lucide-react";
import { outputs, carryEdits, reconcile } from "./outputs.ts";
import celebrateRobotGif from "../gif/Tiny robot celebrates with a bounce.gif";
type Draft = {
  source: string;
  rows: Item[];
  edits: Record<string, string>;
  notes: string;
  notApplicable: Record<string, string>;
};
type History = { past: Draft[]; now: Draft; future: Draft[] };
function reduce(h: History, a: Partial<Draft> | "undo" | "redo"): History {
  if (a === "undo")
    return h.past.length
      ? {
          now: h.past.at(-1)!,
          past: h.past.slice(0, -1),
          future: [h.now, ...h.future],
        }
      : h;
  if (a === "redo")
    return h.future.length
      ? {
          now: h.future[0],
          past: [...h.past, h.now],
          future: h.future.slice(1),
        }
      : h;
  return {
    now: {
      ...h.now,
      ...a,
      ...(a.rows
        ? {
            edits: carryEdits(
              h.now.edits,
              h.now.rows,
              a.rows,
              a.notApplicable ?? h.now.notApplicable,
            ),
          }
        : {}),
    },
    past: [...h.past, h.now].slice(-20),
    future: [],
  };
}
function CopyText({
  text,
  title,
  secondary = false,
}: {
  text: string;
  title: string;
  secondary?: boolean;
}) {
  const [msg, set] = useState("");
  return (
    <>
      <button
        className={secondary ? "outline" : "primary"}
        disabled={!text}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("Copied");
          } catch {
            set("Select and copy manually");
          }
        }}
      >
        <Copy />
        Copy {title}
      </button>
      <small role="status">{msg}</small>
      {msg.startsWith("Select") && (
        <textarea readOnly value={text} onFocus={(e) => e.target.select()} />
      )}
    </>
  );
}
function AnswerForm({
  initial,
  item,
  save,
  cancel,
}: {
  item: Item;
  save: (next: Item) => void;
  cancel?: () => void;
  initial?: string;
}) {
  const [value, set] = useState(initial ?? "");
  const [error, showError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = (cancel ? "dialogAnswer" : "answer") + item.id;
  return (
    <form
      className="answerForm"
      onSubmit={(e) => {
        e.preventDefault();
        const next = answer(item, value);
        if (next === item) {
          showError(true);
          input.current?.focus({ preventScroll: true });
          return;
        }
        save(next);
      }}
    >
      <div>
        <label htmlFor={id}>Client answer</label>
        <input
          ref={input}
          id={id}
          aria-invalid={error}
          aria-describedby={error ? id + "-error" : undefined}
          placeholder="Enter the client’s confirmed answer"
          value={value}
          onChange={(e) => {
            set(e.target.value);
            showError(false);
          }}
        />
        {error && (
          <small id={id + "-error"} role="alert">
            Please give a specific answer. Dates need a day, month and year.
          </small>
        )}
      </div>
      <div className="answerButtons">
        {cancel && (
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        )}
        <button className={cancel ? "primary" : "outline"}>
          Record answer
        </button>
      </div>
    </form>
  );
}

function AnswerDialog({
  initial,
  item,
  close,
  save,
}: {
  item: Item;
  close: () => void;
  initial: string;
  save: (next: Item) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("input")?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="answerDialog"
      ref={ref}
      aria-labelledby="answerTitle"
      aria-describedby="answerPrompt"
      onClick={(e) => closeOnBackdrop(e, close)}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <DialogHeader title={item.label} titleId="answerTitle" onClose={close} />
      {item.quote && <blockquote>{citedWork(item)}</blockquote>}
      <p id="answerPrompt">
        {item.question || "What has the client confirmed?"}
      </p>
      <AnswerForm initial={initial} item={item} save={save} cancel={close} />
    </dialog>
  );
}
function Source({
  source,
  rows,
  focus,
  select,
  onPick,
}: {
  source: string;
  rows: Item[];
  focus: number;
  select: (id: number) => void;
  onPick?: (picked: { quote: string; start: number } | null) => void;
}) {
  const host = useRef<HTMLParagraphElement>(null);
  function captureSelection() {
    if (!onPick) return;
    const sel = window.getSelection();
    const el = host.current;
    if (!sel || !el || sel.rangeCount === 0 || sel.isCollapsed) {
      onPick(null);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) {
      onPick(null);
      return;
    }
    const pre = document.createRange();
    pre.selectNodeContents(el);
    pre.setEnd(range.startContainer, range.startOffset);
    const raw = range.toString();
    const lead = raw.length - raw.trimStart().length;
    const quote = raw.trim();
    const start = pre.toString().length + lead;
    if (quote && source.slice(start, start + quote.length) === quote)
      onPick({ quote, start });
    else onPick(null);
  }
  const selected = rows.find((i) => i.id === focus);
  const spans = rows
    .filter((i) => i.quote)
    .flatMap((i) =>
      i.evidence?.length ? i.evidence.map((e) => ({ ...i, ...e })) : [i],
    )
    .sort(
      (a, b) =>
        Number(b.id === selected?.id) - Number(a.id === selected?.id) ||
        Number(b.status === "Unclear") - Number(a.status === "Unclear") ||
        a.quote.length - b.quote.length,
    );
  const points = [
    ...new Set([
      0,
      source.length,
      ...spans.flatMap((i) => [i.start, i.start + i.quote.length]),
    ]),
  ].sort((a, b) => a - b);
  return (
    <p
      ref={host}
      className="source"
      onMouseUp={captureSelection}
      onKeyUp={captureSelection}
    >
      {points.slice(0, -1).map((p, j) => {
        const matches = spans.filter(
          (i) => i.start <= p && i.start + i.quote.length > p,
        );
        const word = source.slice(p, points[j + 1]);
        return !matches.length ? (
          word
        ) : (
          <span
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (!event.repeat) event.currentTarget.click();
              }
            }}
            key={p}
            data-source={matches[0].id}
            data-method={matches[0].method}
            aria-label={
              word +
              " — " +
              matches[0].status +
              (matches[0].method === "model"
                ? " · Gemini AI"
                : matches[0].method === "spacy"
                  ? " · spaCy"
                  : "")
            }
            className={
              matches.some((m) => m.id === focus) ? "lit" : matches[0].status
            }
            onClick={() =>
              select(
                (matches[0].id === focus && matches.length > 1
                  ? matches[1]
                  : matches[0]
                ).id,
              )
            }
          >
            {word}
          </span>
        );
      })}
    </p>
  );
}
export function Review({
  source: initial,
  autoNlp,
  ai,
  cloudReady = ai,
  back,
}: {
  source: string;
  autoNlp: boolean;
  ai: boolean;
  cloudReady?: boolean;
  back: () => void;
}) {
  const [h, dispatch] = useReducer(reduce, initial, (s) => ({
    now: {
      source: s,
      rows: analyse(s),
      edits: {},
      notes: "",
      notApplicable: {},
    },
    past: [],
    future: [],
  }));
  const { source, rows, edits, notes, notApplicable } = h.now;
  const [tab, show] = useState("Review"),
    [focus, select] = useState(-1),
    [quote, setQuote] = useState(""),
    [quoteAt, setQuoteAt] = useState<number | undefined>(undefined),
    [picked, setPicked] = useState<{ quote: string; start: number } | null>(
      null,
    ),
    [adding, setAdding] = useState(false),
    [kind, setKind] = useState<"Confirmed" | "Unclear" | "Exclusion">(
      "Confirmed",
    ),
    [label, setLabel] = useState(""),
    [task, setTask] = useState(false),
    [addingError, setAddingError] = useState("");
  const ref = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState("All"),
    [reading, setReading] = useState(false);
  const open = rows.filter(
      (i) =>
        !i.optional &&
        i.status !== "Confirmed" &&
        !(!i.quote && notApplicable[i.category]),
    ),
    tasks = rows.filter((i) => i.task && i.status === "Confirmed");
  const applicable = applicableCategories(notApplicable);
  const closed = resolved(rows, notApplicable);
  const percent = applicable.length
    ? Math.round((100 * closed.length) / applicable.length)
    : 0;
  const suggestions = additional(rows).filter(
    ([, , label]) => !rows.some((i) => i.label === label),
  );
  const [aiActive, setAiActive] = useState(ai);
  const [preview, setPreview] = useState(ai);
  const [run, rerun] = useState(0);
  const [nlpStatus, report] = useState("");
  const [nlpQuotes, setNlpQuotes] = useState<NlpCandidate[]>([]);
  const [replacement, setReplacement] = useState("");
  const requestDialog = useRef<HTMLDialogElement>(null);
  const [suggested, setSuggested] = useState("");
  const [pendingAi, setPendingAi] = useState(0);
  const milestones = rows
    .filter((i) => i.category === "Deadline" && (i.quote || i.answer))
    .sort((a, b) => a.start - b.start);
  const [answerId, ask] = useState<number | null>(null);
  const current = open.find((i) => i.id === answerId);
  const [notice, announce] = useState("");
  function saveAnswer(next: Item) {
    const inReview = tab === "Review";
    const visible = inReview
      ? rows.filter(
          (i) => !i.optional && (filter === "All" || i.status === filter),
        )
      : open;
    const idx = visible.findIndex((i) => i.id === next.id);
    const target =
      inReview && filter === "All"
        ? next
        : (visible[idx + 1] ?? visible[idx - 1]);
    ask(null);
    change(next);
    announce(next.label + " answer recorded");
    requestAnimationFrame(() => {
      const element = target
        ? document.getElementById((inReview ? "row" : "answer") + target.id)
        : document.querySelector<HTMLElement>(
            inReview
              ? ".filters button[aria-pressed=true]"
              : "nav button[aria-pressed=true]",
          );
      element?.focus({ preventScroll: true });
      element?.scrollIntoView({ block: "nearest" });
    });
  }
  function change(item: Item) {
    dispatch({ rows: rows.map((i) => (i.id === item.id ? item : i)) });
  }
  function move(item: Item, delta: number) {
    const list = tab === "Questions" ? open : tasks;
    const other = list[list.indexOf(item) + delta];
    if (other)
      dispatch({
        rows: rows.map((i) => (i === other ? item : i === item ? other : i)),
      });
  }
  function locate(id: string) {
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (target?.parentElement instanceof HTMLDetailsElement)
        target.parentElement.open = true;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest" });
    });
  }
  function jump(id: number) {
    select(id);
    setReading(false);
    setFilter("All");
    show("Review");
    locate("row" + id);
  }
  function showSource(id: number) {
    select(id);
    setReading(window.matchMedia("(max-width:760px)").matches);
    requestAnimationFrame(() => {
      const target = ref.current?.querySelector<HTMLElement>(
        '[data-source="' + id + '"]',
      );
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest" });
    });
  }
  const fact = (i: Item) =>
    i.answer ? "Client answer — " + i.answer : citedWork(i);
  const rendered = outputs(rows, notApplicable);
  const generated = rendered["Project brief"].lines.join("\n");
  const checklist = rendered.Checklist.lines.join("\n");
  const questionList = [
    ...new Set(
      open.filter((i) => !i.skip && i.question.trim()).map((i) => i.question),
    ),
  ];
  const questions = questionList.join("\n");
  const clientMessage = questionList.length
    ? "Hi! Before we begin, could you please confirm a few details?\n\n" +
      questionList.map((q, idx) => `${idx + 1}. ${q}`).join("\n")
    : "";
  function editor(title: string, base: string) {
    const key = title + base;
    const draft = edits[key] ?? base;
    return (
      <article className="briefCard">
        <div className="line briefCardHead">
          <h3>{title}</h3>
          <CopyText
            secondary
            title={title.toLowerCase()}
            text={
              draft === base ? base : "Reviewer draft — verify changes\n" + draft
            }
          />
        </div>
        <textarea
          className="long"
          aria-label={title}
          value={draft}
          onChange={(e) =>
            dispatch({ edits: { ...edits, [key]: e.target.value } })
          }
        />
        {draft !== base && (
          <div className="line briefEdited">
            <small>
              Edited by you. Check new wording against the client’s message.
            </small>
            <button
              className="outline"
              onClick={() => dispatch({ edits: { ...edits, [key]: base } })}
            >
              Restore generated text
            </button>
          </div>
        )}
      </article>
    );
  }
  return (
    <main className="workspace">
      <dialog
        className="answerDialog"
        ref={requestDialog}
        aria-labelledby="editRequestTitle"
        onClick={(e) =>
          closeOnBackdrop(e, () => requestDialog.current?.close())
        }
      >
        <DialogHeader
          title="Edit request"
          titleId="editRequestTitle"
          onClose={() => requestDialog.current?.close()}
        />
        <p>
          Recheck this project. Review changes to scope before copying. You can
          undo this update.
        </p>
        <textarea
          aria-label="Revised request"
          rows={7}
          value={replacement}
          onChange={(e) => setReplacement(e.target.value)}
        />
        <p>{replacement.length.toLocaleString("en-US")} / 50,000</p>
        <div className="answerButtons">
          <button type="button" onClick={back}>
            Start over
          </button>
          <button
            type="button"
            onClick={() => requestDialog.current?.close()}
          >
            Cancel
          </button>
          <button
            disabled={!replacement.trim() || replacement.length > 50000}
            className="primary"
            onClick={() => {
              requestDialog.current?.close();
              setPreview(ai);
              rerun((n) => n + 1);
              dispatch({
                source: replacement,
                rows: reconcile(rows, replacement),
              });
              show("Review");
              setFilter("All");
              select(-1);
              setReading(false);
            }}
          >
            Reanalyse
          </button>
        </div>
      </dialog>
      {current && (
        <AnswerDialog
          initial={suggested}
          item={current}
          close={() => ask(null)}
          save={saveAnswer}
        />
      )}
      <div
        role="status"
        className="answerNotice"
        key={notice}
        onAnimationEnd={() => announce("")}
      >
        {notice}
      </div>
      <div className="line">
        <h2>Project review</h2>
        <button
          className="compactScore"
          aria-label="View project readiness"
          onClick={() => {
            setReading(true);
            requestAnimationFrame(() =>
              ref.current?.parentElement
                ?.querySelector("section.readiness")
                ?.scrollIntoView({ block: "nearest" }),
            );
          }}
        >
          {percent}% ready
        </button>
        <button
          onClick={() => {
            setReplacement(source);
            requestDialog.current?.showModal();
          }}
        >
          <Pencil />
          Edit request
        </button>
        {cloudReady && !aiActive && (
          <button
            type="button"
            className="geminiBtn"
            onClick={() => {
              setAiActive(true);
              setPreview(true);
            }}
          >
            <Sparkles />
            Review with Gemini AI
          </button>
        )}
        <button
          aria-label="Undo"
          disabled={!h.past.length}
          onClick={() => dispatch("undo")}
        >
          <Undo2 />
        </button>
        <button
          aria-label="Redo"
          disabled={!h.future.length}
          onClick={() => dispatch("redo")}
        >
          <Redo2 />
        </button>
      </div>
      {aiActive && (
        <AiReview
          checkPhrases={autoNlp}
          key={run + ":" + source}
          preview={preview}
          close={() => setPreview(false)}
          source={source}
          rows={rows}
          onPending={setPendingAi}
          save={(updated) => dispatch({ rows: updated })}
        />
      )}
      <nav>
        <button
          className="mobileSource"
          aria-pressed={reading}
          onClick={() => setReading(true)}
        >
          Source
        </button>
        {["Review", "Questions", "Brief"].map((t) => (
          <button
            key={t}
            aria-pressed={!reading && tab === t}
            onClick={() => {
              setReading(false);
              show(t);
            }}
          >
            {t}
            {t === "Questions" ? " (" + open.length + ")" : ""}
          </button>
        ))}
      </nav>
      <div className={reading ? "columns reading" : "columns"}>
        <aside ref={ref}>
          <section className="panel original">
            <button
              className="mobileSource"
              onClick={() => (focus >= 0 ? jump(focus) : setReading(false))}
            >
              Back to findings
            </button>
            <h3>
              <FileText /> Client request
            </h3>
            <Source
              source={source}
              rows={rows}
              focus={focus}
              select={jump}
              onPick={setPicked}
            />
            {picked && (
              <div className="line selectionBar">
                <small>
                  Selected: “
                  {picked.quote.length > 42
                    ? picked.quote.slice(0, 42) + "…"
                    : picked.quote}
                  ”
                </small>
                <button
                  type="button"
                  className="outline"
                  onClick={() => {
                    setQuote(picked.quote);
                    setQuoteAt(picked.start);
                    setKind("Confirmed");
                    setTask(true);
                    setReading(false);
                    show("Review");
                    setAdding(true);
                  }}
                >
                  Tag selection
                </button>
              </div>
            )}
            <LocalReview
              cloud={aiActive}
              key={run}
              autoNlp={autoNlp}
              report={report}
              source={source}
              rows={rows}
              setQuotes={setNlpQuotes}
            />
          </section>
        </aside>
        <section className="panel results">
          {nlpStatus && <small role="status">{nlpStatus}</small>}
          {aiActive && pendingAi > 0 && (
            <div className="line aiPendingBanner">
              <small>
                <strong>Gemini AI</strong> found {pendingAi} new{" "}
                {pendingAi === 1 ? "suggestion" : "suggestions"} above ready to
                review and apply.
              </small>
              <button
                type="button"
                className="outline"
                onClick={() =>
                  document
                    .getElementById("ai-review-panel")
                    ?.scrollIntoView({ behavior: "smooth", block: "nearest" })
                }
              >
                Review AI suggestions
              </button>
            </div>
          )}
          {tab === "Review" ? (
            <>
              <Findings
                rows={rows.filter((i) => !i.optional)}
                focus={focus}
                filter={filter}
                setFilter={setFilter}
                showSource={showSource}
                adding={adding}
                setAdding={setAdding}
                ai={aiActive}
                pendingAi={pendingAi}
                onEnableAi={
                  cloudReady && !aiActive
                    ? () => {
                        setAiActive(true);
                        setPreview(true);
                      }
                    : undefined
                }
                ask={(id) => {
                  setSuggested("");
                  ask(id);
                }}
                change={change}
                remove={(id) =>
                  dispatch({ rows: rows.filter((i) => i.id !== id) })
                }
              >
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = quote.trim();
                    const start =
                      quoteAt !== undefined &&
                      source.slice(quoteAt, quoteAt + quote.length) === quote
                        ? quoteAt
                        : source.indexOf(quote);
                    const unique =
                      quoteAt !== undefined ||
                      source.lastIndexOf(quote) === start;
                    if (
                      start < 0 ||
                      !trimmed ||
                      !unique ||
                      (kind === "Confirmed" &&
                        !eligibleQuote(source, quote, rows, quoteAt))
                    ) {
                      setAddingError(
                        "Select text from the request or paste a unique client phrase. Resolve any uncertainty or exclusions in Findings first.",
                      );
                      return;
                    }
                    setAddingError("");
                    const isExclusion = kind === "Exclusion";
                    const isUnclear = kind === "Unclear";
                    const asTask = kind === "Confirmed" && task;
                    dispatch({
                      rows: [
                        ...rows.filter(
                          (i) => !(asTask && i.task && i.status === "Missing"),
                        ),
                        {
                          speaker: "client",
                          method: "reviewer",
                          polarity: isExclusion ? "exclude" : "include",
                          evidence: [
                            {
                              sourceId: "request",
                              quote,
                              start,
                              end: start + quote.length,
                            },
                          ],
                          id: Math.max(-1, ...rows.map((i) => i.id)) + 1,
                          category: isUnclear ? "Details" : "Scope",
                          quote,
                          start,
                          label:
                            label.trim() ||
                            (isExclusion
                              ? "Exclusion"
                              : isUnclear
                                ? "Needs clarification"
                                : "Additional scope"),
                          status: isUnclear ? "Unclear" : "Confirmed",
                          question: isUnclear
                            ? "Could you clarify “" + quote + "”?"
                            : "",
                          task: asTask,
                        },
                      ],
                    });
                    setQuote("");
                    setQuoteAt(undefined);
                    setPicked(null);
                    setLabel("");
                    setAddingError("");
                    setFilter("All");
                    setAdding(false);
                  }}
                >
                  <h3>Add verified evidence</h3>
                  <select
                    aria-label="Classification"
                    value={kind}
                    onChange={(e) => {
                      setKind(
                        e.target.value as "Confirmed" | "Unclear" | "Exclusion",
                      );
                      setAddingError("");
                    }}
                  >
                    <option value="Confirmed">Confirmed requirement</option>
                    <option value="Unclear">Unclear — needs clarification</option>
                    <option value="Exclusion">Confirmed exclusion</option>
                  </select>
                  <input
                    aria-label="Finding label"
                    placeholder="Label"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                  <input
                    required
                    aria-label="Exact quote"
                    placeholder="Exact quote (or select text on the left)"
                    value={quote}
                    onChange={(e) => {
                      setQuote(e.target.value);
                      setQuoteAt(undefined);
                      setAddingError("");
                    }}
                  />
                  {kind === "Confirmed" && (
                    <label>
                      <input
                        type="checkbox"
                        checked={task}
                        onChange={() => setTask(!task)}
                      />
                      Add as task
                    </label>
                  )}
                  {addingError && (
                    <small className="formError" role="alert">
                      {addingError}
                    </small>
                  )}
                  <div className="addingActions">
                    <button type="submit" className="outline">
                      Add finding
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingError("");
                        setAdding(false);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </Findings>
              {(suggestions.length > 0 || rows.some((i) => i.optional)) && (
                <details>
                  <summary>Optional decisions</summary>
                  {suggestions.map(([, , label, question]) => (
                    <article key={label}>
                      <p>{question}</p>
                      <button
                        onClick={() =>
                          dispatch({
                            rows: [
                              ...rows,
                              {
                                id: Math.max(-1, ...rows.map((i) => i.id)) + 1,
                                key: "optional-" + label,
                                category: "Details",
                                label,
                                question,
                                reason: question,
                                status: "Missing",
                                start: -1,
                                quote: "",
                                method: "reviewer",
                              },
                            ],
                          })
                        }
                      >
                        Add question
                      </button>
                    </article>
                  ))}
                  {rows
                    .filter((i) => i.optional)
                    .map((i) => (
                      <article key={i.id}>
                        <p>{i.question}</p>
                        <button
                          onClick={() => change({ ...i, optional: false })}
                        >
                          Add question
                        </button>
                      </article>
                    ))}
                </details>
              )}
            </>
          ) : tab === "Questions" ? (
            <>
              <div className="line questionsHeader">
                <div>
                  <h2>Client questions</h2>
                  <p className="questionsSub">
                    Ordered by readiness impact · Confirm answers here or copy
                    to send.
                  </p>
                </div>
                <div className="copyGroup">
                  <CopyText secondary title="questions" text={questions} />
                  <CopyText title="client message" text={clientMessage} />
                </div>
              </div>
              <div className="questionTools">
                <QuestionReview
                  cloud={aiActive}
                  source={source}
                  rows={rows}
                  apply={(updated) => dispatch({ rows: updated })}
                />
                {open.length > 0 && (
                  <ClientReplies
                    key={source}
                    rows={rows}
                    review={(id, value) => {
                      setSuggested(value);
                      ask(id);
                    }}
                  />
                )}
              </div>
              {!open.length && (
                <div className="questionsDone">
                  <img
                    src={celebrateRobotGif}
                    alt=""
                    className="mascotGif mascotCelebrate"
                  />
                  <p className="questionsEmpty">All questions resolved.</p>
                </div>
              )}
              {open.length > 0 && (
                <div className="line questionsBar">
                  <small>
                    Showing all {open.length} open{" "}
                    {open.length === 1 ? "question" : "questions"}
                  </small>
                </div>
              )}
              {open.map((i, idx) => (
                <article
                  key={i.id}
                  className={
                    "questionCard " +
                    (i.status === "Missing"
                      ? "questionMissing"
                      : "questionUnclear") +
                    (i.skip ? " questionSkipped" : "")
                  }
                >
                  <div className="line questionHead">
                    <div className="questionBadges">
                      <span className="questionOrder">#{idx + 1}</span>
                      <span className="questionCat">{i.category}</span>
                      <span className={i.status}>{i.status}</span>
                      {i.method === "model" && (
                        <span className="aiTag">Gemini AI</span>
                      )}
                      {i.skip && <span className="skippedTag">Skipped</span>}
                    </div>
                    <div className="questionControls">
                      <button
                        type="button"
                        aria-label="Move up"
                        disabled={idx === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={idx === open.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown />
                      </button>
                      <button
                        type="button"
                        onClick={() => change({ ...i, skip: !i.skip })}
                      >
                        {i.skip ? "Include" : "Skip"}
                      </button>
                    </div>
                  </div>
                  <div className="questionContext">
                    <b className="questionTitle">{i.label}</b>
                    <p className="questionWhy">{riskReason(i)}</p>
                    {i.quote && (
                      <button
                        type="button"
                        className="questionEvidence"
                        onClick={() => showSource(i.id)}
                      >
                        <FileText />
                        <span>From request: {citedWork(i)}</span>
                      </button>
                    )}
                  </div>
                  <div className="questionPrompt">
                    <span className="fieldLabel">Question to ask client</span>
                    <textarea
                      rows={2}
                      aria-label={"Question for " + i.label}
                      value={i.question}
                      onChange={(e) =>
                        change({ ...i, question: e.target.value })
                      }
                    />
                  </div>
                  <AnswerForm item={i} save={saveAnswer} />
                </article>
              ))}

              <section className="proposalsBox">
                <h3>Private proposals</h3>
                <small>
                  Notes for your own planning — excluded from client messages.
                </small>
                <textarea
                  value={notes}
                  placeholder="Ideas to discuss, excluded from client copy"
                  onChange={(e) => dispatch({ notes: e.target.value })}
                />
              </section>
            </>
          ) : (
            <>
              {milestones.length > 1 && (
                <details>
                  <summary>
                    Timeline · {milestones.length} dates in message order
                  </summary>
                  {milestones.map((i) => (
                    <p key={i.id}>
                      <button onClick={() => jump(i.id)}>
                        {i.label} · {i.answer || i.quote} · {i.status}
                      </button>
                    </p>
                  ))}
                </details>
              )}
              {editor("Project brief", generated)}
              <section className="briefCard deliverablesCard">
                <div className="line briefCardHead">
                  <h3>
                    Deliverables
                    {tasks.some((t) => t.method === "model") && (
                      <span className="aiTag">
                        {tasks.filter((t) => t.method === "model").length} via
                        Gemini AI
                      </span>
                    )}
                  </h3>
                  <small>{tasks.length} confirmed</small>
                </div>
                {!tasks.length && <p>No confirmed deliverables yet.</p>}
                {tasks.map((i, idx) => (
                  <div className="line deliverableRow" key={i.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!i.done}
                        onChange={() => change({ ...i, done: !i.done })}
                      />
                      <span>{fact(i)}</span>
                      {i.method === "model" && (
                        <span className="aiTag">Gemini AI</span>
                      )}
                      {i.method === "spacy" && (
                        <span className="nlpTag">spaCy</span>
                      )}
                    </label>
                    <div className="deliverableControls">
                      <button
                        type="button"
                        aria-label="Move task up"
                        disabled={idx === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        type="button"
                        aria-label="Move task down"
                        disabled={idx === tasks.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown />
                      </button>
                    </div>
                  </div>
                ))}
              </section>
              {editor("Checklist", checklist)}
              <div className="briefFooter">
                <CopyText
                  title="all"
                  text={[
                    edits["Project brief" + generated] !== undefined ||
                    edits["Checklist" + checklist] !== undefined
                      ? "Reviewer draft — verify changes"
                      : "Project brief",
                    edits["Project brief" + generated] ?? generated,
                    "Checklist",
                    edits["Checklist" + checklist] ?? checklist,
                    "Questions",
                    questions,
                  ].join("\n\n")}
                />
              </div>
              {Object.entries(edits)
                .filter(
                  ([key]) =>
                    key !== "Project brief" + generated &&
                    key !== "Checklist" + checklist,
                )
                .map(([key, value]) => (
                  <details key={key}>
                    <summary>
                      Previous draft · check against updated scope
                    </summary>
                    <textarea readOnly value={value} />
                  </details>
                ))}
            </>
          )}
        </section>
        <div className="rightRail">
          <Readiness
            closed={closed}
            excluded={notApplicable}
            onToggleNA={(category, reason) => {
              const next = { ...notApplicable };
              if (reason) next[category] = reason;
              else delete next[category];
              dispatch({ notApplicable: next });
            }}
            go={(category) => {
              const row =
                rows.find(
                  (i) =>
                    !i.optional &&
                    i.category === category &&
                    i.status !== "Confirmed",
                ) ?? rows.find((i) => !i.optional && i.category === category);
              if (row) jump(row.id);
              else {
                show("Review");
                setReading(false);
                setFilter("All");
              }
            }}
          />
          <NlpSuggestions
            quotes={nlpQuotes}
            source={source}
            rows={rows}
            accept={(item) =>
              dispatch({
                rows: [
                  ...rows.filter((i) => !(i.task && i.status === "Missing")),
                  item,
                ],
              })
            }
            dismiss={(q) => {
              if (nlpQuotes.length === 1) report("");
              setNlpQuotes((prev) => prev.filter((v) => v.quote !== q));
            }}
          />
        </div>
      </div>
      <small className="tempNote">
        Temporary review · Copy your work before refreshing.
      </small>
    </main>
  );
}
