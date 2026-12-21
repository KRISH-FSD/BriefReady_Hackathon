import { useState, useRef, useEffect } from "react";
import { suggest, type Engine } from "./provider";
import type { Item } from "./analysis";
export function LocalReview({
  source,
  rows,
  accept,
}: {
  source: string;
  rows: Item[];
  accept: (item: Item) => void;
}) {
  const [quotes, setQuotes] = useState<
    { quote: string; method: "spacy" | "model" }[]
  >([]);
  const [message, status] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const [cloud, enable] = useState(false);
  const consent = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!["127.0.0.1", "localhost"].includes(location.hostname)) return;
    fetch("/api/capabilities")
      .then((r) => (r.ok ? r.json() : null))
      .then((v) => enable(v?.gemini === true))
      .catch(() => enable(false));
  }, []);
  useEffect(() => {
    setQuotes([]);
    status("");
    return () => controller.current?.abort();
  }, [rows]);
  if (!["127.0.0.1", "localhost"].includes(location.hostname)) return null;
  async function run(engine: Engine) {
    const client = new AbortController();
    controller.current = client;

    setBusy(true);
    status(
      engine === "gemini"
        ? "Checking with Google Gemini…"
        : engine === "ollama"
          ? "Checking with the local model…"
          : "Checking phrases…",
    );
    setQuotes([]);
    const timer = setTimeout(() => client.abort(), 16000);
    try {
      const { accepted, warning } = await suggest(
        engine,
        source,
        client.signal,
        rows,
      );
      if (client.signal.aborted) return;
      setQuotes(accepted);
      status(
        warning +
          (accepted.length
            ? "Verify each phrase in context before adding it as a task."
            : "No additional phrases identified."),
      );
    } catch (e) {
      if (controller.current !== client) return;
      status(
        e instanceof DOMException && e.name === "AbortError"
          ? "Check cancelled or timed out. Your review is available."
          : "Local service unavailable. Open BriefReady from the backend and check the selected service.",
      );
    } finally {
      clearTimeout(timer);
      if (controller.current === client) setBusy(false);
    }
  }
  return (
    <details style={{ marginTop: 18 }}>
      <summary>Check for missed tasks</summary>
      <p>
        Send the original request above to the local BriefReady service. Choose
        a phrase check or include Llama 3.2 on this device.
      </p>
      <div className="line">
        <button
          className="outline"
          disabled={busy}
          onClick={() => run("patterns")}
        >
          Check phrases
        </button>
        <button
          disabled={busy || source.length > 1200}
          onClick={() => run("ollama")}
        >
          Include local AI
        </button>
      </div>
      {cloud && (
        <>
          <button disabled={busy} onClick={() => consent.current?.showModal()}>
            Preview Google Gemini request
          </button>
          <dialog ref={consent} aria-label="Google Gemini preview">
            <h3>Send to Google Gemini?</h3>
            <p>
              Only the text below will be shared with Google. Unpaid services
              may use it for product improvement and human review. Use samples
              or anonymised text only.
            </p>
            <textarea readOnly value={source} aria-label="Outgoing text" />
            <button onClick={() => consent.current?.close()}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                consent.current?.close();
                run("gemini");
              }}
            >
              Send once to Google
            </button>
          </dialog>
        </>
      )}
      {source.length > 1200 && (
        <small>Local AI supports short messages up to 1,200 characters.</small>
      )}
      {busy && (
        <button onClick={() => controller.current?.abort()}>Cancel</button>
      )}
      <p role="status">{message}</p>
      {quotes
        .filter(({ quote }) => !rows.some((i) => i.quote === quote))
        .map(({ quote: q, method }) => (
          <article key={q}>
            <small>
              {method === "model" ? "AI suggestion" : "NLP suggestion"}
            </small>
            <p>“{q}”</p>
            <button
              onClick={() =>
                accept({
                  id: Math.max(-1, ...rows.map((i) => i.id)) + 1,
                  label: "Verified task",
                  speaker: "client",
                  evidence: [
                    {
                      sourceId: "request",
                      quote: q,
                      start: source.indexOf(q),
                      end: source.indexOf(q) + q.length,
                    },
                  ],
                  category: "Scope",
                  quote: q,
                  method,
                  polarity: "include",
                  start: source.indexOf(q),
                  status: "Confirmed",
                  task: true,
                  question: "",
                })
              }
            >
              Confirm as task
            </button>
            <button
              onClick={() => setQuotes(quotes.filter((v) => v.quote !== q))}
            >
              Dismiss
            </button>
          </article>
        ))}
    </details>
  );
}
