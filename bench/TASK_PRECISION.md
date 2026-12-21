# Browser checklist precision

Run from the repository root using Node 24.

```sh
node bench/tasks.mjs --fresh --validation --errors --strict
node bench/tasks-baseline.mjs
```

The first command scores the current checkout. The second loads the original frontend sources from commit 07ccb09 using Git and the same runner. It requires the commit in local history and leaves the working tree unchanged. Both run without a model, API key or client data.

## Where 72.7% came from

The original seven reserved messages contained nine expected tasks. Eight of eleven predictions matched. In O27, “Our old site had a blog” promoted both “site” and “blog” from history. In O26, “booking calendar” was reduced to “booking”. Exact scoring counts this as an extra prediction and a missed target. The original seven became regression examples after this investigation.

The broader development set showed how often noun matching lost the role of a phrase. A shop can be a client's business, an app can be the destination for a feature, and a logo can be supplied by the client. None of these mentions necessarily requests new work. The updated engine checks the surrounding clause, preserves the longest supported phrase, and keeps ambiguous mentions out of the checklist.

## Evaluation order

1. The 60 development requests were committed in 7dde5f0 before the initial changes.
2. Engine 8d8f142 was frozen before the 80 messages in fa91e3e. The first evaluation on those messages gave 150 correct tasks, eight extras and 15 misses. Precision was 94.94% and recall was 90.91%. These errors informed the second round, so the set named fresh is now used for regression.
3. Engine bf9449e was frozen before the final 80 validation messages and expected tasks were written and committed in aa4107d. Both versions ran on the same data. The validation results below are from the first evaluation of that engine.

| Set | Engine | Correct | Extra | Missed | Precision | Recall | Exact requests |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original 30 | 07ccb09 | 35 | 3 | 1 | 92.11% | 97.22% | 28 |
| Original 30 | bf9449e | 36 | 0 | 0 | 100% | 100% | 30 |
| Development 60 | 07ccb09 | 61 | 45 | 33 | 57.55% | 64.89% | 17 |
| Development 60 | bf9449e | 94 | 0 | 0 | 100% | 100% | 60 |
| First evaluation 80 | 07ccb09 | 104 | 56 | 61 | 65.00% | 63.03% | 23 |
| First evaluation 80 | bf9449e | 163 | 0 | 2 | 100% | 98.79% | 79 |
| Final validation 80 | 07ccb09 | 100 | 74 | 94 | 57.47% | 51.55% | 14 |
| Final validation 80 | bf9449e | 177 | 5 | 17 | 97.25% | 91.24% | 66 |

Each checklist quote must match one unused expected phrase in its request, ignoring case. Precision divides correct tasks by predictions. Recall divides correct tasks by expected tasks. Exact requests have neither extras nor misses. Evidence offsets must reproduce the original text. The strict check requires unrounded precision of at least 95%, recall of at least 90% and zero invented tasks on empty-scope requests for each set. On final validation, all 182 predicted spans matched their source and all 13 empty-scope messages produced empty checklists.

## Remaining errors

- Five shortened phrases account for five extras and five misses. V015 dropped “customer” from “customer dashboard”. V031, V033, V045 and V080 clipped “API documentation”, “real estate website”, “volunteer registration” and “results page”.
- The other twelve misses cover a correction with “instead”, a map, automatic confirmation emails, a phone link, a menu, two posters, a date filter, a product catalog, three flyers and a three-item list containing “wish list”.
- On the earlier set F073 still needs review for a chart and its dashboard. A dashboard can be a new deliverable or an existing destination.

These are synthetic English examples authored and labelled by the assistant that implemented the rules. They cover common freelance requests with optional work, quotes, chat speakers and project history. Exact task matching cannot establish correctness of the entire brief, speaker attribution, readiness, unlabelled details, other languages or model suggestions. Use an independently labelled sample of consented, anonymised requests for a real-world estimate. Keep the final validation labels fixed when working on the remaining cases and use a new set for any future generalisation claim.

## Recall follow-up

Use `node bench/tasks.mjs --fresh --validation --recall --errors --strict` from the root. This supersedes the earlier thresholds. Each split must recover at least 95% of labelled tasks, meet or exceed 177/182 precision and return no tasks for empty-scope messages.

The former validation split became regression data. Complete phrase boundaries recovered five shortened tasks, new term families recovered five missing concepts, plural print names recovered two counts and catalog spelling recovered one task. A compatible alternative after an exclusion recovered one additional task. Treating a shopping wish list separately from a tentative wish list recovered the remaining three. With unchanged labels, predictions moved from 177 correct, five extra and 17 missed to 194 correct with no extras or misses.

The extractor was frozen in 1d78ac5 before the 60 new English examples were written and committed in 9532bac. The same harness scored both engines.

| Engine | Correct | Extra | Missed | Recall | Precision | Exact requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| c69d1ae | 104 | 20 | 60 | 63.41% | 83.87% | 24/60 |
| 1d78ac5 | 156 | 0 | 8 | 95.12% | 100% | 52/60 |

All 156 predicted evidence spans matched. All ten messages with no agreed work had empty checklists. Remaining misses were guest checkout, style guide, notifications panel, RSVP form, price list, donation link, RSS feed and progress tracking. Earlier F073 still misses two tasks. This narrowly clears the target on a synthetic set written by the implementing assistant. A single additional miss would drop recall below 95%. Independent human-labelled messages are needed to estimate production performance.

## Complex request audit

Run `node bench/tasks.mjs --fresh --validation --recall --complex --final --audit --errors --strict`. Strict mode requires at least 98% recall and exactly 100% precision in each split. Earlier thresholds are historical.

The former eight misses were six phrase families, a polite request and a payment-channel conflict. All 164 previous targets now match. On 50 complex messages, f177d0e recovered 172/175 with one extra. On 30 further messages, 5629248 recovered 129/130 with one extra. Both runs missed the precision threshold. Those two splits are now regression data after improving supplier attribution, handoff formats and routing.

After freeze 260c72e, the 20 messages committed in f304a9f yielded 83 correct predictions of 84 expected, zero extras, 19 exact requests and three correct empty checklists. Recall was 98.81% and precision 100%. Assignment uploads was missed in H005. Older F073 still misses two tasks. All eight suites pass. These English examples were written and labelled by the implementing assistant. This small final sample does not establish production accuracy.

## Typed transfers and dashboard placement

Run `node bench/tasks.mjs --fresh --validation --recall --complex --final --audit --transfer --errors --strict`. The strict check now requires exact task recall and precision per split. The previous sections show historical results and thresholds.

H005 missed assignment uploads because only certain content nouns could start an upload candidate. Replacing assignment with document in an otherwise identical clause produced both requested features. Speaker and intent checks accepted the original phrase when tested separately. The new matcher keeps content type and transfer direction in the exact quote. F073 also required a qualified chart phrase and an indefinite dashboard view. Existing destinations do not create dashboard tasks.

After freezing the extractor in 4f16203, the 40 synthetic examples in 5db4319 were committed before evaluation. Using the same runner with the frontend from ce81d62 produced 128 correct predictions, three extras and 25 misses (83.66% recall and 97.71% precision). The first run on 4f16203 produced 153 correct predictions with zero extras or misses. All six no-work messages had empty checklists. Across all nine sets 1,195 expected tasks matched on 450 messages.

The implementing assistant wrote the English labels. This targeted test measures exact checklist phrases and source offsets. Different wording, ambiguous references and new project types can still cause errors. Independent customer evaluation is outstanding.
