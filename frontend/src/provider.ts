import { eligibleQuote } from "./context.ts";
import type { Item } from "./analysis.ts";
export type Engine = "patterns" | "ollama" | "gemini";
export async function suggest(
  engine: Engine,
  source: string,
  signal: AbortSignal,
  rows: Item[],
) {
  const runId = crypto.randomUUID();
  const res = await fetch("/api/analyse?engine=" + engine, {
    method: "POST",
    redirect: "error",
    signal,
    headers: {
      "Content-Type": "application/json",
      ...(engine === "gemini" ? { "X-BriefReady-Consent": runId } : {}),
    },
    body: JSON.stringify({
      version: 1,
      runId,
      sourceId: "request",
      text: source,
    }),
  });
  if (res.status === 504) throw new DOMException("Timeout", "AbortError");
  if (!res.ok) throw Error();
  const data = await res.json();
  if (
    data.version !== 1 ||
    data.runId !== runId ||
    data.ok !== true ||
    !Array.isArray(data.candidates) ||
    data.candidates.length > 100
  )
    throw Error();

  const accepted: { quote: string; method: "spacy" | "model" }[] = [];
  for (const candidate of data.candidates) {
    const q = candidate?.quote;
    if (
      typeof q !== "string" ||
      !q.trim() ||
      q.length > 180 ||
      q !== candidate.text ||
      candidate.kind !== "feature" ||
      !["model", "spacy"].includes(candidate.method)
    )
      continue;
    if (eligibleQuote(source, q, rows))
      accepted.push({ quote: q, method: candidate.method });
  }
  return {
    accepted,
    warning: data.warnings?.[0]
      ? "Using token rules. Grammar parser unavailable. "
      : "",
  };
}
