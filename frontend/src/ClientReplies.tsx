import { useState } from "react";
import type { Item } from "./analysis.ts";
import { matchReplies } from "./replies.ts";
export function ClientReplies({
  rows,
  review,
}: {
  rows: Item[];
  review: (id: number, value: string) => void;
}) {
  const [text, set] = useState("");
  const suggestions = matchReplies(text, rows);
  return (
    <details className="replyBox">
      <summary>Match a client reply</summary>
      <p>
        Paste one client answer per line with a topic such as “Pages” or
        “Deadline”. Check each match before recording it. This stays in your
        tab.
      </p>
      <textarea
        aria-label="Paste client reply"
        maxLength={50000}
        rows={3}
        value={text}
        onChange={(e) => set(e.target.value)}
      />
      {text.trim() && !suggestions.length && (
        <p role="status">No unique matches. Review the questions below.</p>
      )}
      {suggestions.map(({ item, value }) => (
        <div key={item.id}>
          <p>
            <strong>{item.label}</strong> · {value}
          </p>
          <button className="outline" onClick={() => review(item.id, value)}>
            Review answer
          </button>
        </div>
      ))}
    </details>
  );
}
