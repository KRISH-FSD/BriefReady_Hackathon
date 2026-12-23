import { ShieldAlert, ShieldCheck } from "lucide-react";
import { redactOutgoingText } from "./aiSecurity";

export function useSecurityPreview(
  source: string,
  mask: boolean,
  acknowledged: boolean,
) {
  const scan = redactOutgoingText(source);
  const outgoingText = scan.hits.length && mask ? scan.redacted : source;
  const canSend = !scan.hits.length || mask || acknowledged;
  return { ...scan, outgoingText, canSend };
}

export function SecurityCheck({
  hitsCount,
  summary,
  hasHighRisk,
  mask,
  setMask,
  acknowledged,
  setAcknowledged,
}: {
  hitsCount: number;
  summary: string[];
  hasHighRisk: boolean;
  mask: boolean;
  setMask: (v: boolean) => void;
  acknowledged: boolean;
  setAcknowledged: (v: boolean) => void;
}) {
  if (!hitsCount) {
    return (
      <div className="securityBox securityPass" role="status">
        <ShieldCheck aria-hidden="true" />
        <div>
          <strong>Pre-send security check passed</strong>
          <small>
            Sensitive details are checked and automatically masked before
            sending to AI.
          </small>
        </div>
      </div>
    );
  }
  return (
    <div
      className={
        "securityBox " + (hasHighRisk ? "securityDanger" : "securityWarn")
      }
      role="alert"
    >
      <ShieldAlert aria-hidden="true" />
      <div>
        <strong>Sensitive data detected before sending to AI</strong>
        <p>Found: {summary.join(", ")}.</p>
        <label>
          <input
            type="checkbox"
            checked={mask}
            onChange={(e) => {
              setMask(e.target.checked);
              setAcknowledged(false);
            }}
          />
          Mask sensitive data before sending ({hitsCount}{" "}
          {hitsCount === 1 ? "item" : "items"} hidden)
        </label>
        {!mask && (
          <label>
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
            />
            I reviewed the preview and approve sending unmasked data to Google
            Gemini
          </label>
        )}
      </div>
    </div>
  );
}
