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
