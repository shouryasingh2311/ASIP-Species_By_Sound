# TS3364 · Decisions, provenance and redacted export

[Launch the synthetic demo](https://asip-sound-review-workflow.vercel.app/) to reproduce the decision workflow. The production screenshots and [sample CSV](../../sample_demo_export_TS3364.csv) come from session `QA-1798389298357`. All three rows are excluded from species evaluation.

## Record a decision

The [decision panel](../../src/components/DecisionPanel.jsx) starts timing when a clip opens. It pauses when the tab is hidden or the reviewer pauses the timer. Save & Next records active seconds rounded to two decimal places. The preview masks the reference label during review.

| Clip ID | Key | Decision | Saved correction |
| --- | --- | --- | --- |
| DEMO_001 | 1 | Confirm | — |
| DEMO_002 | 2 | Correct/Reject | No Target Call / Noise Only |
| DEMO_003 | 3 | Uncertain | — |

Correct/Reject requires a correction. Notes are optional. The sample timings reflect automated checks and should be excluded from human timing estimates.

![Decision controls, active timer and expanded provenance preview on DEMO_003](TS3364-panel.png)

## Save and retrieve

The [Supabase schema](../../supabase/schema.sql) defines `public.review_records` with a database UUID and 22 export fields. Each row captures the session, reviewer, clip and mode, target and reference provenance, evaluation eligibility, simulated prediction and confidence, decision, correction, notes, active time, source and licence, substitute flag and timestamps.

The [storage adapter](../../src/lib/supabaseClient.js) upserts by session, reviewer, mode and clip, mirrors rows in localStorage and retries pending saves when connectivity returns. Clearing the test browser's storage and reloading retrieved all three rows from Supabase. SQL independently confirmed each decision. The prototype allows public reads and edits, so use pseudonyms and non-sensitive observations only.

## Verify the export

Open Records, select the session and choose Export CSV. The [privacy guard](../../src/lib/privacyGuard.js) and [CSV importer](../../src/lib/csvUtils.js) strip prohibited headers, check anonymised clip IDs and scan text including notes for sensitive terms and coordinate patterns. Review free text manually for place names that pattern matching could miss.

The sample passed the exact header-order check. The audit found **22/22 columns, 0 banned columns and 0 GPS patterns** across three records. Both `npm test` and `npm run build` passed on base commit `9c8ad16`.

![Privacy audit showing three decisions, all 22 fields and zero detected leaks](TS3364-audit.png)
