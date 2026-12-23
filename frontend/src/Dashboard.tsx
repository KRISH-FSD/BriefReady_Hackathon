import { citedWork } from "./outputs.ts";
import { riskReason } from "./context.ts";
import {
  Check,
  CircleHelp,
  CircleMinus,
  ChevronRight,
  Plus,
  FileText,
} from "lucide-react";
import { useState } from "react";
import { categories, type Item } from "./analysis";

export function Readiness({
  closed,
  go,
}: {
  closed: string[];
  go: (category: string) => void;
}) {
  const percent = Math.round((100 * closed.length) / categories.length);
  return (
    <section className="panel readiness">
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
            {closed.length} of {categories.length} resolved
          </p>
        </div>
      </div>
      {categories.map((c) => {
        const ok = closed.includes(c);
        return (
          <button key={c} onClick={() => go(c)} className="category">
            {c}
            <span className={ok ? "Confirmed" : "Unclear"}>
              {ok ? <Check /> : <CircleHelp />}
              {ok ? "Resolved" : "Open"}
            </span>
          </button>
        );
      })}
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
  children: React.ReactNode;
}) {
  const [adding, add] = useState(false);
  const statuses = ["All", "Confirmed", "Unclear", "Missing"];
  const visible = rows.filter((i) => filter === "All" || i.status === filter);
  return (
    <>
      <div className="line">
        <h2>Findings</h2>
        <button
          className="primary"
          aria-expanded={adding}
          onClick={() => add(!adding)}
        >
          <Plus />
          {adding ? "Close" : "Add finding"}
        </button>
      </div>
      {adding && (
        <div
          className="adding"
          onSubmit={() => {
            setFilter("All");
          }}
        >
          {children}
        </div>
      )}
      <div className="filters" aria-label="Filter findings">
        {statuses.map((s) => (
          <button
            key={s}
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
                <b>{i.label}</b>
                <p>
                  {i.answer
                    ? "Client answer — " + i.answer
                    : i.status === "Confirmed"
                      ? citedWork(i)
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
