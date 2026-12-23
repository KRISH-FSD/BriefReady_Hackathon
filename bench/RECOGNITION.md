# Recognition and source layout audit

## Scope

Compared the revised analyzer with the local working copy immediately before this change, including its pending changes to list and form field recognition. The landing-page screenshot was transcribed manually. No private or public request text was saved in this report. The input and output contract remains three requirement statuses. AI review finding roles now also distinguish objectives and constraints.

The screenshot request retained two confirmed tasks and four form fields. The UI showed eight source highlights before and thirteen after, including two goal phrases and three tentative quality expectations. Two eligible spaCy suggestions became zero. In Chrome at 390 and 1300 pixels the source matched the input. The first long requirement wrapped across three and two lines respectively. Both its prefix and trailing punctuation aligned with the adjacent text.

## Public replay

Each link below supplied a client-description excerpt. The first twelve are diagnostic. They include examples inspected during development. The last three were selected and tested after the last code change. Sources were deliberately searched for goal wording, web design, dashboard and app requests. The sample is small, English-only and labeled by one reviewer. Source pages may change. The fingerprint is the first 16 hex characters of SHA-256 of the UTF-8 excerpt. Ranges are zero-based half-open character positions of the minimum target expression within each excerpt.

Count an explicit goal hit if a Confirmed Business objective finding contains the preselected goal expression. Other work, implied benefits and unresolved goals do not count. Automatic goal hits rose from 0/7 to 6/7 in diagnostics and 0/3 to 3/3 in the last batch. Neither version reported a confirmed business objective in the five absence controls. The missed HR example introduced KPI tracking as its focus and included an explicit contrast. All primary quotes matched their source offsets. This measures a specific finding type, not general understanding.

The number of automatic checklist items was unchanged at 26 plus 9. These lists include partial or duplicate tasks. They were not independently labeled for task precision or recall. On the twelve diagnostic excerpts, eligible spaCy suggestions dropped from ten to zero. They included hiring qualifications and disconnected modifiers. The impact on genuinely missed capabilities in those excerpts remains unknown.

| Public excerpt | Characters | Fingerprint | Goal anchor | Before | After |
|---|---:|---|---|---|---|
| [Professional Services Website Design](https://www.freelancer.com/projects/web-design/professional-services-website-design-40866780) | 609 | 41c26c66eae74bf3 | None | absent | absent |
| [WordPress Lead-Gen Business Site](https://www.vn.freelancer.com/projects/web-development/wordpress-lead-gen-business-site) | 272 | af65136267142b27 | 61–94 | miss | hit |
| [Responsive Business Info Website - 01/12/2026 21:16 EST](https://www.freelancer.com/projects/graphic-design/responsive-business-info-website-est) | 232 | 7f9c9d2498abbbd5 | 118–138 | miss | hit |
| [Real Estate Lead-Gen Landing Page](https://www.freelancer.com/projects/web-design/real-estate-lead-gen-landing-40736963) | 429 | 6a2b268dadc9e15d | 122–157 | miss | hit |
| [Lead-Generating Responsive Business Website](https://www.tr.freelancer.com/projects/web-development/lead-generating-responsive-business) | 420 | 814887372e1c7ba7 | 24–62 | miss | hit |
| [Build Professional Landing Page Website](https://www.freelancer.com/projects/web-design/build-professional-landing-page-website) | 877 | 3701c13fbc4ecd80 | None | absent | absent |
| [Interactive HR Performance Dashboard -- 2](https://www.my.freelancer.com/projects/data-visualization/interactive-performance-dashboard) | 279 | 0791b53e7af0d624 | 109–144 | miss | miss |
| [Engaging Sales Analytics Dashboard](https://www.freelancer.com/projects/data-visualization/engaging-sales-analytics-dashboard) | 401 | e9c47c7eada81cb9 | 155–187 | miss | hit |
| [Interactive Sales Dashboard in Power BI](https://www.fr.freelancer.com/projects/excel/interactive-sales-dashboard-power-39352792) | 749 | 64204e106067c6ef | 287–305 | miss | hit |
| [Android Mobile App Development](https://www.freelancer.com/projects/android/android-mobile-app-development-39078878) | 596 | 0a88ab128f549e07 | None | absent | absent |
| [Versatile App Development](https://www.freelancer.com/projects/app-development/versatile-app-development) | 420 | c4b5db870e4773f9 | None | absent | absent |
| [Personal Android App Development](https://www.freelancer.com/projects/android/personal-android-app-development-38758993) | 450 | 60fb517c11e784aa | None | absent | absent |
| [Physical Therapy Clinic Website](https://www.freelancer.com/projects/web-design/physical-therapy-clinic-website) | 711 | f632f1fb6e0ad178 | 172–203 | miss | hit |
| [Lead-Gen Focused Landing Page for Fitness Studio](https://www.freelancer.com/projects/website-design/lead-gen-focused-landing-page-39117651) | 545 | c3f5d7522831d189 | 112–126 | miss | hit |
| [Service-Oriented Web Design](https://www.freelancer.com/projects/website-design/service-oriented-web-design) | 645 | 76271b9a73f32892 | 125–156 | miss | hit |

## Other verification

The controlled final set stayed at 86 correct tasks, 2 extra and 3 missed. Including eligible spaCy suggestions yielded 88 correct, 2 extra and 1 missed. The rules-only regression set of 450 requests passed. Also passed 41 intelligence cases, 20 question checks, 89 frontend tests, 18 backend tests, lint, type checking, both builds, nine Chrome review journeys and a static subpath smoke test. The browser tests cover wrapping, keyboard activation, focus restoration and the previous readiness and undo journey. Dependency warnings remain. Gemini responses were simulated. No public deployment, paid inference or independent accessibility certification.
