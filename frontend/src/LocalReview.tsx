import { useEffect, useState, useRef } from "react";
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
  const [quotes, setQuotes] = useState<string[]>([]);
  const [message, status] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  if (!["127.0.0.1", "localhost"].includes(location.hostname)) return null;
  async function run(model: boolean) {
    const client = new AbortController();
    controller.current = client;
    const runId = crypto.randomUUID();
    setBusy(true);
    status(model ? "Checking with the local model…" : "Checking phrases…");
    setQuotes([]);
    const timer = setTimeout(() => client.abort(), 16000);
    try {
      const res = await fetch(
        "/api/analyse?engine=" + (model ? "ollama" : "patterns"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            version: 1,
            runId,
            sourceId: "request",
            text: source,
          }),
          signal: client.signal,
          redirect: "error",
        },
      );
      if (res.status === 504) throw new DOMException("Timeout", "AbortError");
      if (!res.ok) throw Error();
      const data = await res.json();
      if (
        data.runId !== runId ||
        !data.ok ||
        data.version !== 1 ||
        !Array.isArray(data.candidates)
      )
        throw Error();
      const valid: string[] = data.candidates
        .map((c: { quote: string }) => c.quote)
        .filter(
          (q: unknown) =>
            typeof q === "string" &&
            q.trim() &&
            source.includes(q) &&
            source.indexOf(q) === source.lastIndexOf(q) &&
            !rows.some((i) => i.quote === q),
        );
      setQuotes(valid);
      status(
        valid.length
          ? "Verify each phrase in context before adding it as a task."
          : "No additional phrases identified.",
      );
    } catch (e) {
      status(
        e instanceof DOMException && e.name === "AbortError"
          ? "Check cancelled or timed out. Your review is available."
          : "Local service unavailable. Open BriefReady from the backend and check the selected service.",
      );
    } finally {
      clearTimeout(timer);
      setBusy(false);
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
        <button className="outline" disabled={busy} onClick={() => run(false)}>
          Check phrases
        </button>
        <button
          disabled={busy || source.length > 1200}
          onClick={() => run(true)}
        >
          Include local AI
        </button>
      </div>
      {source.length > 1200 && (
        <small>Local AI supports short messages up to 1,200 characters.</small>
      )}
      {busy && (
        <button onClick={() => controller.current?.abort()}>Cancel</button>
      )}
      <p role="status">{message}</p>
      {quotes
        .filter((q) => !rows.some((i) => i.quote === q))
        .map((q) => (
          <article key={q}>
            <p>“{q}”</p>
            <button
              onClick={() =>
                accept({
                  id: Math.max(-1, ...rows.map((i) => i.id)) + 1,
                  label: "Verified task",
                  category: "Scope",
                  quote: q,
                  start: source.indexOf(q),
                  status: "Confirmed",
                  task: true,
                  question: "",
                })
              }
            >
              Confirm as task
            </button>
            <button onClick={() => setQuotes(quotes.filter((v) => v !== q))}>
              Dismiss
            </button>
          </article>
        ))}
    </details>
  );
}
