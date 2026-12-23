import { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { eligibleQuote } from "./context";
import { SecurityCheck, useSecurityPreview } from "./SecurityCheck";
import { DialogHeader, closeOnBackdrop } from "./dialog";
import { suggest, type Engine } from "./provider";
import type { Item } from "./analysis";

export type NlpCandidate = { quote: string; method: "spacy" | "model" };

export function NlpSuggestions({
  quotes,
  source,
  rows,
  accept,
  dismiss,
}: {
  quotes: NlpCandidate[];
  source: string;
  rows: Item[];
  accept: (item: Item) => void;
  dismiss: (quote: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const visible = quotes.filter(
    ({ quote }) =>
      !rows.some((i) => i.quote === quote) && eligibleQuote(source, quote, rows),
  );
  if (!visible.length) return null;
  const active = Math.min(index, visible.length - 1);
  const { quote: q, method } = visible[active];
  return (
    <section className="nlpSuggestions" aria-label="NLP suggestions">
      <div className="line nlpHeader">
        <div>
          <b>NLP suggestions ({visible.length})</b>
          <small>Review one by one before confirming as a task.</small>
        </div>
        {visible.length > 1 && (
          <div className="nlpPager">
            <button
              type="button"
              aria-label="Previous NLP suggestion"
              onClick={() =>
                setIndex((active - 1 + visible.length) % visible.length)
              }
            >
              <ChevronLeft />
            </button>
            <span>
              {active + 1} / {visible.length}
            </span>
            <button
              type="button"
              aria-label="Next NLP suggestion"
              onClick={() => setIndex((active + 1) % visible.length)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="nlpGrid">
        <article key={q} className="nlpCard">
          <div className="nlpMeta">
            <small className="nlpBadge">
              {method === "model" ? "AI suggestion" : "NLP suggestion"}
            </small>
            <p className="nlpQuote" title={q}>
              “{q}”
            </p>
          </div>
          <div className="nlpActions">
            <button
              type="button"
              className="outline"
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
            <button type="button" onClick={() => dismiss(q)}>
              Dismiss
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}

export function LocalReview({
  cloud,
  source,
  rows,
  autoNlp,
  report,
  setQuotes,
}: {
  cloud: boolean;
  source: string;
  rows: Item[];
  autoNlp: boolean;
  report: (message: string) => void;
  setQuotes: React.Dispatch<React.SetStateAction<NlpCandidate[]>>;
}) {
  const [message, status] = useState("");
  const [busy, setBusy] = useState(false);
  const [mask, setMask] = useState(true);
  const [acknowledged, setAcknowledged] = useState(false);
  const security = useSecurityPreview(source, mask, acknowledged);
  const controller = useRef<AbortController | null>(null);

  const consent = useRef<HTMLDialogElement>(null);

  const [initial] = useState({ source, rows, autoNlp });
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!initial.autoNlp) return;
    const client = new AbortController();
    controller.current = client;
    const timer = setTimeout(() => client.abort(), 5000);
    setBusy(true);
    report("Browser rules complete. Checking for missed tasks with spaCy…");
    suggest("patterns", initial.source, client.signal, initial.rows)
      .then(({ accepted, warning }) => {
        if (controller.current !== client) return;
        if (client.signal.aborted || warning) throw Error();
        setQuotes(accepted);
        report(
          accepted.length
            ? "Rules + spaCy · Review suggested tasks above Findings."
            : "Rules + spaCy · No extra tasks found.",
        );
      })
      .catch(() => {
        if (controller.current === client)
          report(
            "Browser rules complete. Local spaCy check unavailable or cancelled.",
          );
      })
      .finally(() => {
        clearTimeout(timer);
        if (controller.current === client) {
          controller.current = null;
          setBusy(false);
        }
      });
    return () => {
      clearTimeout(timer);
      client.abort();
    };
  }, [initial, report]);
  useEffect(() => {
    if (source !== initial.source) {
      setQuotes([]);
      report("");
    } else
      setQuotes((q) => q.filter((c) => eligibleQuote(source, c.quote, rows)));
    status("");
    return () => {
      controller.current?.abort();
      controller.current = null;
      setBusy(false);
      report("");
    };
  }, [source, rows, initial, report, setQuotes]);
  if (
    !["127.0.0.1", "localhost"].includes(location.hostname) &&
    !autoNlp &&
    !cloud
  )
    return null;
  async function run(engine: Engine) {
    if (engine === "gemini" && !cloud) return;
    const client = new AbortController();
    controller.current = client;

    report("");
    setBusy(true);
    status(
      engine === "gemini"
        ? "Checking with Google Gemini…"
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
        engine === "gemini" ? security.outgoingText : source,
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
      if (controller.current === client) {
        controller.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <details ref={panel} style={{ marginTop: 18 }}>
      <summary>Check for missed tasks</summary>
      <p>
        Check phrases runs spaCy on this device. Verify each suggestion against
        the request before confirming it.
      </p>
      <div className="line">
        <button
          type="button"
          className="outline"
          disabled={busy}
          onClick={() => run("patterns")}
        >
          Check phrases
        </button>
      </div>
      {cloud && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => consent.current?.showModal()}
          >
            Preview Google Gemini request
          </button>
          <dialog
            ref={consent}
            className="answerDialog"
            aria-label="Google Gemini preview"
            onClick={(e) => closeOnBackdrop(e, () => consent.current?.close())}
          >
            <DialogHeader
              title="Send to Google Gemini?"
              onClose={() => consent.current?.close()}
            />
            <p>
              Only the text below will be shared with Google. Unpaid services
              may use it for product improvement and human review. Use samples
              or anonymised text only.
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
              readOnly
              value={security.outgoingText}
              aria-label="Outgoing text"
            />
            <div className="answerButtons">
              <button type="button" onClick={() => consent.current?.close()}>
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                disabled={!security.canSend}
                onClick={() => {
                  consent.current?.close();
                  run("gemini");
                }}
              >
                Send once to Google
              </button>
            </div>
          </dialog>
        </>
      )}

      {busy && (
        <button onClick={() => controller.current?.abort()}>Cancel</button>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
