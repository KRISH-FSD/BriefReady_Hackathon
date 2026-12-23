import { eligibleQuote } from "./context.ts";
import type { Item } from "./analysis.ts";
// A deadline fragment or a request for pricing is not a new deliverable.
export function metadataOnly(quote: string) {
  return /^(?:it|that|this|them|everything|these|those)(?:$| (?:by|before|after|within|in|next|ready|done|asap)\b)|^(?:an? |the )?(?:(?:rough|separate|updated|detailed|cost|project) )?(?:estimate|quote|proposal|timeline|price|cost|meeting|update|call|budget|details|information)(?:$| (?:separately|first|only|for|on|about|by|before|without|asap)\b)/i.test(
    quote,
  );
}
export type Engine = "patterns" | "gemini";
export async function suggest(
  engine: Engine,
  source: string,
  signal: AbortSignal,
  rows: Item[],
  outgoingText = source,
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
      text: outgoingText,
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
      (engine === "patterns" && candidate.method !== "spacy") ||
      !["model", "spacy"].includes(candidate.method)
    )
      continue;
    if (
      metadataOnly(q) ||
      /^(?:it|them|this|that|us|me|you|him|her|one|ones|something|everything|anything|things|features|work|task|solution)$/i.test(
        q,
      )
    )
      continue;
    const start = source.indexOf(q);
    if (
      start < 0 ||
      /[-‐‑]/.test(source[start - 1] ?? "") ||
      /[-‐‑]/.test(source[start + q.length] ?? "")
    )
      continue;
    if (!accepted.some((c) => c.quote === q) && eligibleQuote(source, q, rows))
      accepted.push({ quote: q, method: candidate.method });
  }
  return {
    accepted: accepted
      .filter(
        (c) =>
          !accepted.some(
            (other) => other.quote !== c.quote && other.quote.includes(c.quote),
          ),
      )
      .map((c) => ({ ...c, quote: c.quote.replace(/^(?:a|an|the) +/i, "") }))
      .filter((c) => eligibleQuote(source, c.quote, rows)),
    warning: data.warnings?.[0]
      ? "Using token rules. Grammar parser unavailable. "
      : "",
  };
}

export async function capabilities(signal: AbortSignal) {
  if (import.meta.env.MODE === "standalone") return;
  if (!["localhost", "127.0.0.1"].includes(location.hostname)) return;
  const r = await fetch("/api/capabilities", {
    signal,
    redirect: "error",
    cache: "no-store",
  });
  const caps = r.ok && (await r.json());
  return {
    parser: caps?.parser === true && caps.initialNlp === true,
    gemini: caps?.gemini === true,
  };
}
