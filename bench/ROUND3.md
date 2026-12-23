# Task extraction audit, 23 December 2026

The initial 56 misses were missed checklist capabilities. Some had evidence elsewhere in the review. The application has **not demonstrated 95% recall on unseen briefs**.

## Method

I replayed the same plain English descriptions against the captured frontend at commit 0145434 and the revised browser analysis. Sources are public posts linked below. The job description excludes bids, navigation, marketplace tags and retrieved site metadata. Web excerpts can be incomplete and postings can change. No raw client messages are included. Analysis is deterministic with no accepted spaCy or model suggestions. It measures the automatic checklist before user corrections.

These are manual capability judgements by Codex, with reference tasks identified before reviewing each batch. There was no independent adjudicator. Each predicted line matches at most one distinct reference capability. Duplicates count as extra predictions. In a grouped requirement, extra requested actions can count as missed even if a user can infer them from one line. Scope choices are reviewed conservatively. Known ambiguity in the original labels was retained, including both property contact options. This is a different metric from exact quote matching on synthetic fixtures.

Precision divides matches by predictions. Recall divides matches by expected tasks. Rows below show matches/predictions. Zero predictions give undefined precision, with zero recall for a nonempty reference. Totals pool counts.

## Original 12 development cases

| Request | Expected | Before | After | Original misses | Interpretation |
|---|---:|---:|---:|---|---|
| [School](https://www.freelancer.com/projects/mongodb/complete-react-online-school-platform) | 11 | 3/3 | 11/11 | student management, course uploads, course management, assessments/grading, MongoDB connection, remaining UI, API endpoints, business logic | Progress and remaining work appeared in separate sentences. Shared nouns needed their own evidence. |
| [Restaurant ordering](https://www.fr.freelancer.com/projects/web-development/fine-dining-ordering-website) | 14 | 9/10 | 13/14 | kitchen dashboard, order alerts, edit items, hide items, deployment instructions | Action groups and publication instructions were bundled. The kitchen alert still has competing delivery methods. |
| [Sales workbook](https://www.freelancer.com/projects/data-analysis/Sales-Report-Excel-Automation) | 3 | 3/3 | 3/3 | None | The original checklist covered all labels. |
| [Photography](https://www.freelancer.com/projects/web-design/elegant-photography-portfolio-website-40738918) | 10 | 5/5 | 9/9 | navigation, image optimisation, owner updates, file handover, handoff guide | A walkthrough and requirements are expressed through adjectives and handover clauses. Owner updates remain buried in a stack choice. |
| [Store update](https://www.freelancer.com/projects/seo-writing/shopify-product-payment-setup) | 7 | 2/2 | 7/7 | write descriptions, edit listings, remove listings, device checks, test purchase | Writing, editing, removing and verifying were mixed with supplied inputs. |
| [Mobile expenses](https://www.freelancer.com/projects/android-app-development/Android-Personal-Expense-Tracking-App) | 13 | 6/6 | 13/13 | android app, edit, delete, category management, balance calculation, local storage, source handover | A platform restriction, grouped actions and local storage with an undecided tool obscured scope. |
| [Property search](https://www.freelancer.com/projects/web-development/homes-for-sale-listings-website-40862809) | 9 | 4/4 | 7/7 | filter, contact, request viewing, add listings, update listings | Grouped search and editing actions shared objects. The contact and viewing options remain a client decision. |
| [Flyer](https://www.freelancer.com/projects/poster-design/event-flyer-poster-design) | 3 | 1/1 | 3/3 | event design, high-res export | One sentence requested both artwork and export formats. |
| [Nonprofit](https://www.freelancer.com/projects/cms/non-profit-website-volunteers-donations) | 10 | 3/6 | 10/11 | donations, articles, success stories, events, email confirmation, credentials, round of tweaks | Self-service actions and multiple deliverables shared phrases with alternatives. |
| [Gym system](https://www.freelancer.com/projects/web-development/custom-upgrades-for-gym-software) | 12 | 4/5 | 12/13 | attendance, profile editing, recurring charges, capacity, portal feed, invoice delivery automation, database scripts, deployment guide | A list mixed separate tools, workflows, reports and handover files. |
| [Inventory](https://www.freelancer.com/projects/visual-basic/excel-consultant-for-inventory) | 5 | 2/2 | 5/5 | name autocomplete, barcode entry, return scan matching | The request described a series of user actions across several sentences. |
| [Business card](https://www.freelancer.com/projects/vector-design/classic-logo-card-design) | 5 | 4/5 | 5/5 | usage guide | Delivery formats and a quality adjective preceded an actual handover document. |

The original 46/52 correct out of 102 expected became 98/101. Precision rose from 88.5% to 97.0% and recall from 45.1% to 96.1%. Of the original 56 misses, 52 were recovered under the same scoring convention. The kitchen alert, owner photo updates and two property enquiry options remain unmatched. Three surplus lines cover browsing detail, accessibility treated as a task, and duplicate invoice output. The precision threshold holds on this replay.

## Public requests collected after the checkpoint

| Batch | Description | Expected | Before | Final replay |
|---|---|---:|---:|---:|
| A | [Construction](https://www.freelancer.com/projects/web-design/construction-website-with-local-seo) | 7 | 1/1 | 7/7 |
| A | [Food delivery](https://www.freelancer.com/projects/flutter/full-featured-food-delivery-app) | 31 | 8/12 | 31/32 |
| A | [Financial dashboards](https://www.freelancer.com/projects/power-bi/power-financial-dashboards-suite) | 4 | 0/0 | 3/3 |
| A | [Conference banner](https://www.freelancer.com/projects/adobe-illustrator/exhibitor-conference-banner-design) | 4 | 2/3 | 4/5 |
| A | [File script](https://www.freelancer.com/projects/data-analysis/file-management) | 2 | 1/1 | 2/2 |
| A | [Rentals](https://www.freelancer.com/projects/web-development/equipment-rental-booking-platform) | 17 | 0/0 | 17/18 |
| B | [Corporate site](https://www.freelancer.com/projects/elementor/corporate-website-development-elementor) | 8 | 3/3 | 8/8 |
| B | [Stock and billing](https://www.freelancer.com/projects/css/inventory-billing-management-system) | 33 | 0/0 | 18/21 |
| B | [Packaging](https://www.freelancer.com/projects/packaging-design/minimalist-bottle-packaging-design) | 5 | 0/0 | 5/5 |
| B | [Travel app](https://www.freelancer.com/projects/mobile-app-development/mobile-application-development-for) | 1 | 1/2 | 1/2 |
| B | [Excel dashboard](https://www.freelancer.com/projects/charts/specialist-needed-for-excel-dashboard) | 12 | 10/13 | 10/13 |
| B | [Online store](https://www.freelancer.com/projects/web-development/build-modern-online-store-40867333) | 4 | 4/4 | 4/4 |
| C | [Page replacement](https://www.freelancer.com/projects/wordpress/Redesign-WordPress-Services-Page) | 6 | 1/2 | 6/7 |
| C | [Business app](https://www.fr.freelancer.com/projects/web-development/business-management-web-app) | 15 | 4/4 | 15/15 |
| C | [Brand identity](https://www.freelancer.com/projects/branding/complete-bold-brand-identity) | 6 | 0/0 | 6/7 |
| C | [Appointments](https://www.freelancer.com/projects/ios/appointment-booking-mobile-app-build) | 6 | 1/3 | 6/7 |
| D | [Member forum](https://www.freelancer.com/projects/web-development/startup-networking-membership-portal) | 17 | 9/9 | 9/9 |
| D | [Cash flow workbook](https://www.freelancer.com/projects/financial-modeling/Annual-Cashflow-Model) | 6 | 3/3 | 3/3 |
| D | [Salon booking](https://www.freelancer.com/projects/web-development/salon-booking-commerce-website) | 15 | 3/3 | 3/3 |
| D | [Logo](https://www.freelancer.com/projects/adobe-illustrator/Logo-Design-From-Detailed-Brief-40521597) | 3 | 2/2 | 2/2 |
| D | [Task manager](https://www.freelancer.com/projects/ai-development/task-management-web-app) | 8 | 3/3 | 3/3 |

Batches A, B and C exposed parsing issues and were used to refine the rules. On first inspection their predicted checklist texts were effectively unchanged from the baseline. Across those 16 cases the initial 36/48 matches out of 161 became 143/156 on replay. Their replay precision is 91.7% and recall 88.8%. These results include development feedback. In particular a long finance and inventory brief had zero tasks at first because a heading looked like a speaker.

Batch D is the final independent check against five previously unseen postings. The last correction to prevent a bid date from swallowing a later feature list did not change these outputs. Both versions matched 20/20 out of 49. Task precision was 100% in this small sample and recall was 40.8%. No further tuning was done on these cases. A line can match the task subject while still containing unwanted context. Short labels such as menus and schedules were credited to their matching capability. More demanding exact-text or independently scored results could be lower.

## What was still missed in batch D

- **Member forum** — member discovery, public threads, private messages, group chats, payment gateway, moderation, tagging, search.
- **Cash flow workbook** — assumption tab/input linking, annual profit and loss, cashflow schedule.
- **Salon booking** — multi-treatment booking, live calendar, slot confirmation, shop, product management, checkout, inventory, cross-selling, admin area, payment gateway, reminders, SEO.
- **Logo** — working file.
- **Task manager** — authentication, task CRUD, live tracking, suggestions, API.

These 29 tasks cluster around implied workflows, combined nouns, secondary outputs, phase boundaries and nested specifications. A single line may still carry several responsibilities. Do not present this as a trained model accuracy estimate. Prioritise an independently labelled corpus covering these patterns, a second reviewer, explicit labels for variants versus separate tasks, and a new test batch that remains untouched. Keep any model-assisted additions subject to evidence checks and user confirmation.
