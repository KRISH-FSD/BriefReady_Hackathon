import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Moon,
  Sun,
  CircleHelp,
  File,
  Copy,
  Sparkles,
  Monitor,
  Smartphone,
  Tag,
  ShieldCheck,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { capabilities } from "./provider";
import { Review } from "./Review";
const examples = [
  {
    icon: Monitor,
    name: "Website redesign",
    text: "Build a modern three-page site by June 10. We’ll supply the copy. No online payments.",
  },
  {
    icon: Smartphone,
    name: "Mobile app",
    text: "We need a simple mobile app with user login and push notifications ASAP. Maybe a dashboard later. Budget ₹80,000.",
  },
  {
    icon: Tag,
    name: "Branding",
    text: "Create a premium logo and style guide for our café. We will supply photos. Deliver by September 15, 2027.",
  },
];
function App() {
  const [dark, toggle] = useState(false),
    [input, set] = useState(""),
    [source, start] = useState(""),
    [error, warn] = useState("");
  const [ai, setAI] = useState(false);
  const [ready, setReady] = useState(false);
  const [parser, setParser] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    capabilities(controller.signal)
      .then((available) => {
        if (available && !controller.signal.aborted) {
          setReady(available.gemini);
          if (available.parser) setParser(true);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const help = useRef<HTMLDialogElement>(null);
  function replace(value: string) {
    if (!input || input === value || confirm("Replace your current request?")) {
      set(value);
      warn("");
    }
  }
  return (
    <div className={dark ? "app dark" : "app"}>
      <header>
        <strong>
          <Layers />
          BriefReady
        </strong>
        <button onClick={() => help.current?.showModal()}>
          <CircleHelp />
          How it works
        </button>
        <button aria-label="Toggle theme" onClick={() => toggle(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      <dialog ref={help}>
        <h2>How it works</h2>
        <p>
          Paste a direct client message in English. Review the quotes and check
          who is speaking. Local rules can miss context, especially in forwarded
          chats.
        </p>
        <p>
          Edit the questions, record client answers and copy your draft. Your
          work stays in this tab and clears on refresh.
        </p>
        <button className="primary" onClick={() => help.current?.close()}>
          Got it
        </button>
      </dialog>
      {source ? (
        <Review
          source={source}
          autoNlp={parser === true}
          ai={ai && ready}
          back={() => {
            if (confirm("Return to the request and discard this review?")) {
              setAI(false);
              start("");
            }
          }}
        />
      ) : (
        <main className="entry">
          <h1>
            Turn a client request into a <span>clear brief.</span>
          </h1>
          <p>
            Spot unclear details, uncover missing decisions, and draft your
            project brief.
          </p>
          <section className="editor">
            <div className="line">
              <label htmlFor="request">
                <File />
                Client request
              </label>
              <button
                onClick={async () => {
                  try {
                    replace(await navigator.clipboard.readText());
                  } catch {
                    warn("Click the text field and paste with Ctrl+V or ⌘V.");
                  }
                }}
              >
                <Copy />
                Paste
              </button>
            </div>
            {import.meta.env.MODE === "standalone" ? (
              <div className="modeBar">
                <ShieldCheck aria-hidden="true" />
                <small>
                  Private review in this browser. Copy your work before
                  refreshing.
                </small>
              </div>
            ) : (
              <div className="modeBar">
                <button
                  type="button"
                  aria-label="AI mode"
                  aria-pressed={ai}
                  aria-describedby="modeHint"
                  disabled={!ready}
                  onClick={() => setAI(!ai)}
                >
                  <Sparkles /> AI mode <span>{ai ? "On" : "Off"}</span>
                </button>
                <small id="modeHint">
                  {!ready
                    ? "Gemini unavailable · Local analysis available"
                    : ai
                      ? "Review scope, conflicts and questions. Preview before sending to Google."
                      : "Use Gemini for an optional second review."}
                </small>
              </div>
            )}
            <textarea
              id="request"
              placeholder="Paste a client email, chat, or project description here…"
              value={input}
              onChange={(e) => {
                set(e.target.value);
                warn("");
              }}
            />
            {parser !== null && (
              <label className="parserOption">
                <input
                  type="checkbox"
                  checked={parser}
                  onChange={(e) => setParser(e.target.checked)}
                />
                Check for missed tasks with spaCy on this device
              </label>
            )}
            <div className="line">
              <small>{input.length.toLocaleString("en-US")} / 10,000</small>
              <button
                className="primary"
                onClick={() => {
                  if (!input.trim() || input.length > 10000)
                    warn("Enter a request between 1 and 10,000 characters.");
                  else start(input);
                }}
              >
                <Sparkles />
                Analyse request
              </button>
            </div>
          </section>
          {error && <p role="alert">{error}</p>}
          <div className="examples">
            <b>Try an example:</b>
            {examples.map(({ icon: Icon, name, text }) => (
              <button key={name} onClick={() => replace(text)}>
                <Icon />
                {name}
              </button>
            ))}
          </div>
          <footer>
            <ShieldCheck />
            {ai
              ? "Google only receives data you approve."
              : "Processed on your device."}
          </footer>
        </main>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
