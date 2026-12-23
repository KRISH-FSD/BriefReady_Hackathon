# BriefReady — Project Ideas & Notes

A running log of architecture, intelligence, and feature ideas for BriefReady.

---

## 1. Adaptive Auto-Routing vs. Official Privacy Rule (4-Tier Cascade)
*Added: 21 Dec 2026*

**Core Idea:** Automatically route each client query across detection tiers based on query complexity, while strictly obeying BriefReady's privacy and opt-in rules (Architecture Two Section 9).

- **Local Tiers (Tier 1 Browser Rules → Tier 2 `spaCy` NLP → Tier 3 Local Ollama):**
  - Since all three run locally on the user's device / loopback, the app can **automatically switch and cascade** between them based on query complexity and unclassified clauses.
- **Cloud Tier (Tier 4 Cloud LLM API):**
  - Per Architecture Two Section 9: **"Never silently switch from local to cloud."**
  - When Tiers 1–3 leave complex/ambiguous clauses unsolved or low-confidence, do **not** auto-send to the cloud. Instead, show a smart opt-in prompt:
    > *"3 complex sentences couldn't be classified locally — Run Cloud AI? (Preview outgoing text first)"*
  - Only after the user gives **1-click confirmation** (with outgoing text previewed) does the request go to the Cloud API.
- **Result:** Gives both **query-adaptive intelligence routing** and **100% privacy/opt-in compliance**.

---

## 2. 4-Engine Comparison Matrix (Strengths, Weaknesses, Cost & Speed)
*Added: 21 Dec 2026*

| Engine | Best At | Weak At | Cost & Speed |
| :--- | :--- | :--- | :--- |
| **Rules** | Dates, money, vague words (`"ASAP"`), missing-info checklist | Meaning, indirect phrasing | Free, instant |
| **NLP (`spaCy`)** | Sentence structure: what `"no"`, `"without"`, or `"if"` applies to | Idioms, implied needs | Free, fast, needs backend |
| **Local LLM** | Casual language, simple implied needs, privacy | Can invent things, can be slow | No API fee, needs a good machine |
| **Cloud LLM** | Long chats, many speakers, implied needs | Can still be wrong; data leaves the device | Paid, needs internet |
