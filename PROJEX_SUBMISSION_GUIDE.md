# ProjeX submission guide · Impact X · Task 3

Shourya Singh · 1AT25CS168 · 27 December 2026

[Live workstation](https://asip-sound-review-workflow.vercel.app) · [GitHub repository](https://github.com/shouryasingh2311/ASIP-Species_By_Sound) · [Runbook](https://github.com/shouryasingh2311/ASIP-Species_By_Sound/blob/main/README.md)

## Verified evidence

Production returned HTTP 200. Chrome played all three synthetic clips and checked nonblank STFT canvases. The test cleared local browser storage before reload. Supabase returned all three reviews for session QA-1798389298357. SQL confirmed the decisions and the public.review_records schema, unique index idx_review_unique_clip_session and enabled RLS with SELECT, INSERT and UPDATE policies. The prototype permits public reads and edits. Use pseudonyms and non-sensitive observations only.

Attach [sample_demo_export_TS3364.csv](sample_demo_export_TS3364.csv) to TS3364. It contains 22 ordered fields and three synthetic, evaluation-excluded records. Automated test timings must be excluded from human performance estimates. Reviewers can open the live workstation without downloading the code.

## Screenshot checklist

The submission ZIP contains production screenshots. Keep these out of Git.

1. TS3363.png shows DEMO_001, the policy pill, player, playhead and spectrogram.
2. TS3364-panel.png shows decisions, timer and expanded provenance. Attach TS3364-audit.png alongside it to show the 22/22 check and zero detected leaks. The modal obscures the panel, so these are separate captures.
3. TS3365.png shows the three records after reload. Select session QA-1798389298357 in Records to reproduce.

## proj/TS3363 · Playback and spectrogram

> I verified playback and interactive spectrogram rendering for all three synthetic examples at https://asip-sound-review-workflow.vercel.app. Reviewers can seek, loop, change speed and inspect frequency bands. Audio stays in the browser. These examples test the workflow only. Source https://github.com/shouryasingh2311/ASIP-Species_By_Sound

## proj/TS3364 · Decisions and provenance

> I saved Confirm, Correct/Reject with a noise correction, and Uncertain. The attached sample_demo_export_TS3364.csv includes decision times and provenance in the 22-field Task 4 format. The audit found zero banned columns and zero coordinate patterns. All three rows are synthetic and excluded from evaluation. Demo https://asip-sound-review-workflow.vercel.app · Source https://github.com/shouryasingh2311/ASIP-Species_By_Sound

## proj/TS3365 · Review flow

Hold closure until Smriti’s permitted 20–30 clips have been reviewed. Replace bracketed values with measured results after comparing the retrieved records with the manifest and export.

> The production demo retrieved all three synthetic decisions from Supabase after browser storage was cleared. For the permitted public substitute batch, we reviewed [count] clips for [species], retrieved [count] saved rows and verified [count] exported rows against the manifest. Privacy audit result [result]. Predictions were imported as a simulated baseline. Audio remained local. Demo https://asip-sound-review-workflow.vercel.app · Source https://github.com/shouryasingh2311/ASIP-Species_By_Sound

## proj/TS3362 · Parent progress

> Impact X implemented browser playback, STFT inspection, timed review decisions, blind re-label sampling, cloud retrieval and audited exports. We verified the synthetic flow end to end. Assessment of the permitted public substitute batch remains pending under TS3365. No classifier was trained or run. Live app https://asip-sound-review-workflow.vercel.app · Source https://github.com/shouryasingh2311/ASIP-Species_By_Sound · Instructions https://github.com/shouryasingh2311/ASIP-Species_By_Sound/blob/main/README.md
