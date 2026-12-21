import { LocalReview } from "./LocalReview";
import { useState, useReducer, useRef } from "react";
import { analyse, answer, resolved, categories, type Item } from "./analysis";
import { Undo2, Redo2, Copy, ArrowUp, ArrowDown } from "lucide-react";
type Draft = { rows: Item[]; edits: Record<string, string>; notes: string };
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
    now: { ...h.now, ...a },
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
function Question({ item, update }: { item: Item; update: (a: Item) => void }) {
  const [value, set] = useState("");
  return (
    <>
      <textarea
        aria-label="Question"
        value={item.question}
        onChange={(e) => update({ ...item, question: e.target.value })}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const next = answer(item, value);
          if (next === item) alert("Enter a settled client answer.");
          else update(next);
        }}
      >
        <input
          placeholder="Client-confirmed answer"
          aria-label="Client answer"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
        <button className="outline">Record answer</button>
      </form>
    </>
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
    .sort((a, b) => Number(b === selected) - Number(a === selected));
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
          <button
            key={p}
            className={matches.includes(selected!) ? "lit" : matches[0].status}
            onClick={() =>
              select(
                (matches[0] === selected && matches.length > 1
                  ? matches[1]
                  : matches[0]
                ).id,
              )
            }
          >
            {word}
          </button>
        );
      })}
    </p>
  );
}
export function Review({ source, back }: { source: string; back: () => void }) {
  const [h, dispatch] = useReducer(reduce, source, (s) => ({
    now: { rows: analyse(s), edits: {}, notes: "" },
    past: [],
    future: [],
  }));
  const { rows, edits, notes } = h.now;
  const [tab, show] = useState("Review"),
    [focus, select] = useState(-1),
    [quote, setQuote] = useState(""),
    [label, setLabel] = useState(""),
    [task, setTask] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const open = rows.filter((i) => i.status !== "Confirmed"),
    tasks = rows.filter((i) => i.task && i.status === "Confirmed");
  const closed = resolved(rows);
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
  function jump(id: number) {
    select(id);
    show("Review");
    requestAnimationFrame(() => document.getElementById("row" + id)?.focus());
  }
  const fact = (i: Item) =>
    i.answer ? "Client answer — " + i.answer : "“" + i.quote + "”";
  const lines = rows.map(
    (i) =>
      i.label +
      " — " +
      (i.status === "Confirmed"
        ? fact(i)
        : "To be confirmed" + (i.quote ? " (“" + i.quote + "”)" : "")),
  );
  const generated = lines.join("\n");
  const checklist = tasks
    .map((i) => (i.done ? "☑ " : "☐ ") + fact(i))
    .join("\n");
  const questions = open
    .filter((i) => !i.skip && i.question.trim())
    .map((i) => i.question)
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
      <div className="line">
        <h2>Project review</h2>
        <button onClick={back}>Edit request</button>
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
      <nav>
        {["Review", "Questions", "Brief"].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => show(t)}>
            {t}
            {t === "Questions" ? " (" + open.length + ")" : ""}
          </button>
        ))}
      </nav>
      <div className="columns">
        <aside ref={ref} className="panel">
          <h3>Client request</h3>
          <Source source={source} rows={rows} focus={focus} select={jump} />
          <LocalReview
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
          <hr />
          <h3 aria-live="polite">
            {Math.round((closed.length / 6) * 100)}% ready · {closed.length} of
            6 resolved
          </h3>
          <progress max="6" value={closed.length} />
          <p>
            {closed.length === 6
              ? "Ready for review"
              : "Open decisions — " +
                categories.filter((c) => !closed.includes(c)).join(", ")}
          </p>
          <small>Temporary review · Copy your work before refreshing.</small>
        </aside>
        <section className="panel">
          {tab === "Review" ? (
            <>
              <h3>Findings</h3>
              <p>Check each quote against the original message.</p>
              {rows.map((i) => (
                <article
                  key={i.id}
                  id={"row" + i.id}
                  tabIndex={-1}
                  className={focus === i.id ? "selected" : ""}
                >
                  <div className="line">
                    <b>{i.label}</b>
                    <small className={i.status}>{i.status}</small>
                  </div>
                  {i.quote && (
                    <button
                      className="quote"
                      onClick={() => {
                        select(i.id);
                        ref.current?.scrollIntoView({ block: "nearest" });
                      }}
                    >
                      “{i.quote}”
                    </button>
                  )}
                  {i.answer && <p>{fact(i)}</p>}
                  {i.status !== "Confirmed" && <p>{i.question}</p>}
                  <details>
                    <summary>Correct finding</summary>
                    {(i.quote || i.answer) && (
                      <button
                        onClick={() =>
                          change({
                            ...i,
                            status: "Unclear",
                            answer: undefined,
                            question:
                              i.question ||
                              "Could you clarify " +
                                i.label.toLowerCase() +
                                "?",
                          })
                        }
                      >
                        Ask for clarification
                      </button>
                    )}
                    {i.quote && (
                      <button
                        onClick={() =>
                          change({
                            ...i,
                            status: "Confirmed",
                            answer: undefined,
                          })
                        }
                      >
                        Verify quote
                      </button>
                    )}
                    <button
                      onClick={() =>
                        dispatch({ rows: rows.filter((r) => r !== i) })
                      }
                    >
                      Remove
                    </button>
                  </details>
                </article>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const start = source.indexOf(quote);
                  if (
                    start < 0 ||
                    !quote.trim() ||
                    source.lastIndexOf(quote) !== start
                  )
                    return alert(
                      "Paste an exact, unique phrase from the request.",
                    );
                  dispatch({
                    rows: [
                      ...rows,
                      {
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
                  placeholder="Label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
                <input
                  required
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
            </>
          ) : tab === "Questions" ? (
            <>
              <h3>Client questions</h3>
              {!open.length && <p>All questions resolved.</p>}
              {open.map((i) => (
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
                  {i.quote && <p>“{i.quote}”</p>}
                  <Question item={i} update={change} />
                </article>
              ))}
              <CopyText title="questions" text={questions} />
              <h3>Private proposals</h3>
              <textarea
                value={notes}
                placeholder="Ideas to discuss, excluded from client copy"
                onChange={(e) => dispatch({ notes: e.target.value })}
              />
            </>
          ) : (
            <>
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
