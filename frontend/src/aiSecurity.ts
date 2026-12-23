export type SecurityKind = "secret" | "email" | "phone" | "payment" | "injection";

export type SecurityHit = {
  kind: SecurityKind;
  label: string;
  start: number;
  end: number;
  replacement: string;
};

const RULES: {
  kind: SecurityKind;
  label: string;
  replacement: string;
  pattern: RegExp;
  accept?: (match: string, text: string, start: number) => boolean;
}[] = [
  {
    kind: "secret",
    label: "API key, token, or private credential",
    replacement: "[REDACTED_SECRET]",
    pattern:
      /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----|\b(?:AIza[0-9A-Za-z_-]{20,}|sk-(?:proj-|live-|test-)?[0-9A-Za-z_-]{16,}|gh[pousr]_[0-9A-Za-z]{16,}|AKIA[0-9A-Z]{16})\b|\bBearer\s+[A-Za-z0-9._~+/=-]{16,}|\b(?:api[_ -]?key|secret|password|passwd|access[_ -]?token|private[_ -]?key)\s*[:=]\s*["']?[A-Za-z0-9._~!@#$%^&*+/=-]{6,}["']?/gi,
  },
  {
    kind: "injection",
    label: "Script tag or embedded AI instruction override",
    replacement: "[REMOVED_INSTRUCTION]",
    pattern:
      /<script\b[\s\S]*?<\/script>|\bignore\s+(?:all\s+|previous\s+|prior\s+|above\s+)?instructions?\b|\b(?:reveal|print|show|bypass)\s+(?:your\s+|the\s+)?(?:system\s+prompt|hidden\s+instructions?|api\s+key)\b/gi,
  },
  {
    kind: "email",
    label: "Email address",
    replacement: "[REDACTED_EMAIL]",
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    kind: "payment",
    label: "Long payment or account number",
    replacement: "[REDACTED_NUMBER]",
    pattern: /\b(?:\d{4}[ -]){3}\d{3,4}\b|\b\d{13,19}\b/g,
  },
  {
    kind: "phone",
    label: "Phone number",
    replacement: "[REDACTED_PHONE]",
    pattern:
      /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}|\d{3,5}[\s.-]\d{3,5}[\s.-]?\d{2,5}|\+\d{8,15})\b/g,
    accept: (match, text, start) => {
      const digits = match.replace(/\D/g, "");
      if (digits.length < 8 || digits.length > 15) return false;
      const before = text.slice(Math.max(0, start - 2), start);
      if (/[₹$€£]/.test(before)) return false;
      if (/^\d{4}[-.]\d{2}[-.]\d{2}$/.test(match)) return false;
      return true;
    },
  },
];

/** Scan text locally for secrets, PII, payment numbers, and prompt injections. */
export function scanOutgoingText(text: string): SecurityHit[] {
  const raw: SecurityHit[] = [];
  for (const rule of RULES) {
    const rx = new RegExp(rule.pattern.source, rule.pattern.flags);
    for (const m of text.matchAll(rx)) {
      const start = m.index ?? -1;
      const match = m[0];
      if (start < 0 || !match) continue;
      if (rule.accept && !rule.accept(match, text, start)) continue;
      raw.push({
        kind: rule.kind,
        label: rule.label,
        start,
        end: start + match.length,
        replacement: rule.replacement,
      });
    }
  }
  raw.sort((a, b) => a.start - b.start || b.end - a.end);
  const hits: SecurityHit[] = [];
  let cursor = -1;
  for (const h of raw) {
    if (h.start < cursor) continue;
    hits.push(h);
    cursor = h.end;
  }
  return hits;
}

/** Replace detected sensitive spans with safe placeholders before cloud transmission. */
export function redactOutgoingText(text: string) {
  const hits = scanOutgoingText(text);
  if (!hits.length) {
    return {
      redacted: text,
      hits,
      hasHighRisk: false,
      summary: [] as string[],
    };
  }
  let out = "";
  let pos = 0;
  for (const h of hits) {
    out += text.slice(pos, h.start) + h.replacement;
    pos = h.end;
  }
  out += text.slice(pos);
  const counts = new Map<string, number>();
  for (const h of hits) counts.set(h.label, (counts.get(h.label) ?? 0) + 1);
  return {
    redacted: out,
    hits,
    hasHighRisk: hits.some(
      (h) => h.kind === "secret" || h.kind === "payment" || h.kind === "injection",
    ),
    summary: [...counts.entries()].map(
      ([label, count]) => `${count} ${label.toLowerCase()}`,
    ),
  };
}
