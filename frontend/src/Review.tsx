import { citedWork } from "./outputs.ts";
import { AiReview } from "./AiReview";
import { QuestionReview } from "./QuestionReview";
import { eligibleQuote } from "./context.ts";
import { ClientReplies } from "./ClientReplies";
import { additional } from "./decisions.ts";
import { Findings, Readiness } from "./Dashboard";
import "./dashboard.css";
import { Pencil, FileText } from "lucide-react";
import { LocalReview } from "./LocalReview";
import { useState, useReducer, useRef, useLayoutEffect } from "react";
import { analyse, answer, resolved, type Item } from "./analysis";
import { Undo2, Redo2, Copy, ArrowUp, ArrowDown } from "lucide-react";
import { outputs, carryEdits, reconcile } from "./outputs.ts";
type Draft = {
  source: string;
  rows: Item[];
  edits: Record<string, string>;
  notes: string;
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
      ...(a.rows ? { edits: carryEdits(h.now.edits, h.now.rows, a.rows) } : {}),
    },
    past: [...h.past, h.now].slice(-20),
    future: [],
  };
}
function CopyText({ text, title }: { text: string; title: string }) {
  const [msg, set] = useState("");
  return (
    <>
      <button
        className="primary"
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
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <h2 id="answerTitle">{item.label}</h2>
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
}: {
  source: string;
  rows: Item[];
  focus: number;
  select: (id: number) => void;
}) {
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
    <p className="source">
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
            aria-label={word + " — " + matches[0].status}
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
  back,
}: {
  source: string;
  autoNlp: boolean;
  ai: boolean;
  back: () => void;
}) {
  const [h, dispatch] = useReducer(reduce, initial, (s) => ({
    now: { source: s, rows: analyse(s), edits: {}, notes: "" },
    past: [],
    future: [],
  }));
  const { source, rows, edits, notes } = h.now;
  const [tab, show] = useState("Review"),
    [focus, select] = useState(-1),
    [quote, setQuote] = useState(""),
    [label, setLabel] = useState(""),
    [task, setTask] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState("All"),
    [reading, setReading] = useState(false);
  const open = rows.filter((i) => !i.optional && i.status !== "Confirmed"),
    tasks = rows.filter((i) => i.task && i.status === "Confirmed");
  const closed = resolved(rows);
  const suggestions = additional(rows).filter(
    ([, , label]) => !rows.some((i) => i.label === label),
  );
  const [all, expand] = useState(false);
  const [preview, setPreview] = useState(ai);
  const [run, rerun] = useState(0);
  const [nlpStatus, report] = useState("");
  const [replacement, setReplacement] = useState("");
  const requestDialog = useRef<HTMLDialogElement>(null);
  const [suggested, setSuggested] = useState("");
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
  const rendered = outputs(rows);
  const generated = rendered["Project brief"].lines.join("\n");
  const checklist = rendered.Checklist.lines.join("\n");
  const questions = [
    ...new Set(
      open.filter((i) => !i.skip && i.question.trim()).map((i) => i.question),
    ),
  ]
    .slice(0, all ? undefined : 5)
    .join("\n");
  function editor(title: string, base: string) {
    const key = title + base;
    const draft = edits[key] ?? base;
    return (
      <article>
        <h3>{title}</h3>
        <textarea
          className="long"
          aria-label={title}
          value={draft}
          onChange={(e) =>
            dispatch({ edits: { ...edits, [key]: e.target.value } })
          }
        />
        {draft !== base && (
          <>
            <p>
              Edited by you. Check new wording against the client’s message.
            </p>
            <button
              onClick={() => dispatch({ edits: { ...edits, [key]: base } })}
            >
              Restore generated text
            </button>
          </>
        )}
        <CopyText
          title={title.toLowerCase()}
          text={
            draft === base ? base : "Reviewer draft — verify changes\n" + draft
          }
        />
      </article>
    );
  }
  return (
    <main className="workspace">
      <dialog
        className="answerDialog"
        ref={requestDialog}
        aria-label="Edit request"
      >
        <h2>Edit request</h2>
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
        <p>{replacement.length} / 10,000</p>
        <button
          disabled={!replacement.trim() || replacement.length > 10000}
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
        <button onClick={() => requestDialog.current?.close()}>Cancel</button>
        <button onClick={back}>Start over</button>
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
              ref.current
                ?.querySelector("section.readiness")
                ?.scrollIntoView({ block: "nearest" }),
            );
          }}
        >
          {Math.round((100 * closed.length) / 6)}% ready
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
      {ai && (
        <AiReview
          checkPhrases={autoNlp}
          key={JSON.stringify([run, source, rows])}
          preview={preview}
          close={() => setPreview(false)}
          source={source}
          rows={rows}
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
            <Source source={source} rows={rows} focus={focus} select={jump} />
            <LocalReview
              cloud={ai}
              key={run}
              autoNlp={autoNlp}
              report={report}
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
            />
          </section>
          <Readiness
            closed={closed}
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
          <small>Temporary review · Copy your work before refreshing.</small>
        </aside>
        <section className="panel results">
          {tab === "Review" ? (
            <>
              {nlpStatus && <small role="status">{nlpStatus}</small>}
              <Findings
                rows={rows.filter((i) => !i.optional)}
                focus={focus}
                filter={filter}
                setFilter={setFilter}
                showSource={showSource}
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
                    const start = source.indexOf(quote);
                    if (
                      start < 0 ||
                      !quote.trim() ||
                      source.lastIndexOf(quote) !== start ||
                      !eligibleQuote(source, quote, rows)
                    )
                      return alert(
                        "Use a unique client phrase for new work. Resolve any uncertainty or exclusions in Findings first.",
                      );
                    dispatch({
                      rows: [
                        ...rows.filter(
                          (i) => !(task && i.task && i.status === "Missing"),
                        ),
                        {
                          speaker: "client",
                          method: "reviewer",
                          polarity: "include",
                          evidence: [
                            {
                              sourceId: "request",
                              quote,
                              start,
                              end: start + quote.length,
                            },
                          ],
                          id: Math.max(-1, ...rows.map((i) => i.id)) + 1,
                          category: "Scope",
                          quote,
                          start,
                          label: label.trim() || "Additional scope",
                          status: "Confirmed",
                          question: "",
                          task,
                        },
                      ],
                    });
                    setQuote("");
                    setLabel("");
                  }}
                >
                  <h3>Add verified evidence</h3>
                  <input
                    aria-label="Finding label"
                    placeholder="Label"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                  <input
                    required
                    aria-label="Exact quote"
                    placeholder="Exact quote"
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={task}
                      onChange={() => setTask(!task)}
                    />
                    Add as task
                  </label>
                  <button className="outline">Add finding</button>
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
              <div className="line">
                <h2>Client questions</h2>
                <CopyText title="questions" text={questions} />
              </div>
              <QuestionReview
                cloud={ai}
                source={source}
                rows={rows}
                apply={(updated) => dispatch({ rows: updated })}
              />
              {!open.length && <p>All questions resolved.</p>}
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
              {open.length > 5 && (
                <button onClick={() => expand(!all)}>
                  {all
                    ? "Show top five"
                    : "Show all " + open.length + " questions"}
                </button>
              )}
              {(all ? open : open.slice(0, 5)).map((i) => (
                <article key={i.id}>
                  <div className="line">
                    <b>{i.label}</b>
                    <button aria-label="Move up" onClick={() => move(i, -1)}>
                      <ArrowUp />
                    </button>
                    <button aria-label="Move down" onClick={() => move(i, 1)}>
                      <ArrowDown />
                    </button>
                    <button onClick={() => change({ ...i, skip: !i.skip })}>
                      {i.skip ? "Include" : "Skip"}
                    </button>
                  </div>
                  {i.quote && <p>{citedWork(i)}</p>}
                  <textarea
                    aria-label={"Question for " + i.label}
                    value={i.question}
                    onChange={(e) => change({ ...i, question: e.target.value })}
                  />
                  <AnswerForm item={i} save={saveAnswer} />
                </article>
              ))}

              <h3>Private proposals</h3>
              <textarea
                value={notes}
                placeholder="Ideas to discuss, excluded from client copy"
                onChange={(e) => dispatch({ notes: e.target.value })}
              />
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
              <h3>Deliverables</h3>
              {!tasks.length && <p>No confirmed deliverables yet.</p>}
              {tasks.map((i) => (
                <div className="line" key={i.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!i.done}
                      onChange={() => change({ ...i, done: !i.done })}
                    />
                    {fact(i)}
                  </label>
                  <button aria-label="Move task up" onClick={() => move(i, -1)}>
                    <ArrowUp />
                  </button>
                  <button
                    aria-label="Move task down"
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown />
                  </button>
                </div>
              ))}
              {editor("Checklist", checklist)}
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
      </div>
    </main>
  );
}
