# BriefReady | Round 3

## Problem and users

Freelancers and small teams receive client messages that mix requests, assumptions, missing decisions and exclusions. An estimate can go wrong when the reviewer overlooks one task or treats a suggestion as a commitment.

## Demo

1. Open the site, choose Website redesign and select Analyse request. It should start at 50% with one checklist task, four questions and no payment task.
2. Select a finding to check the supporting phrase. Show how a mobile user can return to the finding. Unresolved categories explain what is holding readiness back.
3. Answer Pages with Home, Work and Contact. Readiness stays at 50% until the other decisions in the category are resolved. Give the year 2027 for Delivery date. Readiness rises to 67%. Undo returns to 50%.
4. Open Brief, correct the draft and copy it. The freelancer decides what to send. Refresh clears this review.
5. Try a multi-role request. For example, ask for a warehouse portal where staff must be able to view, edit and delete shipments. Check each verb and object against its highlighted source.

## How it works

The static package runs React, strict TypeScript and Vite assets locally in the browser. English rules identify evidence, group related statements and separate tasks from open decisions. The same project state drives the brief, editable checklist and prioritised questions. Shared nouns retain their own source spans. There is no remote service dependency in this release. A separate loopback development setup supports optional spaCy suggestions and a preview-based Gemini workflow.

## Evidence and limits

The previous 12-case checklist improved from 46 to 98 matched capabilities out of 102. That replay informed the code. The separate final five public descriptions matched 20 of 49 on both builds. The results show that review is still necessary, especially for multi-stage or narrative work. No productivity or user satisfaction gains have been established. See the [evaluation](bench/ROUND3.md) for source links, denominators, manual scoring conventions and the full 56-miss analysis.

Chrome exercised the deployed asset layout locally at 320, 360, 390, 768, 1024, 1280 and 1366 pixels across the scripted journeys and public replays. Coverage included keyboard activation, copy, refresh, long input, horizontal fit and returning from clarification. Tests include 75 frontend tests, 8 browser journeys in the regular build, the standalone browser check, 450 task regression requests, 41 intelligence cases and 20 context checks. This is functional testing. A screen-reader audit and representative user feedback remain outstanding.

## Privacy, control and accessibility

The standalone build keeps the working request in memory. Its content policy prevents API connections. No sign-in, tracking script or client messaging service is required. Clipboard data leaves the app when the user copies it. Use a trusted HTTPS host and avoid private messages on shared devices. The packaged files include dependency notices. Readiness counts resolved categories and is not an accuracy or approval score. Status labels, keyboard controls, original quotes, editable outputs, undo and clipboard fallback keep the reviewer in control.

## Delivery

Use Node 24 in the frontend directory. Install locked dependencies with `npm ci`, then run `npm run build:static`. Serve the contents of `dist-static` under an HTTPS origin or subdirectory with a trailing slash. The root of that folder contains index.html, licenses.txt and assets. The prepared ZIP contains those files directly. Extract it before uploading to a normal file host. Do not expose the source checkout or a development server. The archive is for static hosting. It does not include the optional Python server or credentials.

For a local demonstration after extracting the ZIP, run `python -m http.server 4173 --bind 127.0.0.1` inside the extracted folder and open [the local demo](http://127.0.0.1:4173/). Opening index.html directly from the file system can prevent module loading. On the target host check keyboard navigation, paste, clarification, copying and reload. Confirm there are no missing fonts, external scripts or API requests. Keep the previous build for rollback.

## Roadmap and submission

Obtain a second independent set of labels, improve coverage of nested tasks and stage boundaries, then measure on a new blind batch. Confirm keyboard and assistive technology support with users. Before submission, verify judge access to the source repository and include the organiser's participant and contribution details. Use [disclosures](DISCLOSURES.md) for the recorded assistance and dependencies. These tests do not substitute for participant contributions or interviews.
