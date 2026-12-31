# ASIP · Identifying Species by Sound

Impact X · Atria Institute of Technology · ProjeX TS3362–TS3365

[Launch the live demo](https://asip-sound-review-workflow.vercel.app) · public repository [shouryasingh2311/ASIP-Species_By_Sound](https://github.com/shouryasingh2311/ASIP-Species_By_Sound) · [ProjeX guide](PROJEX_SUBMISSION_GUIDE.md) · [Sample CSV](sample_demo_export_TS3364.csv)

ASIP helps reviewers listen to wildlife recordings, inspect a spectrogram and confirm, correct or flag a prediction as uncertain. Each batch covers one target species. Audio stays on the reviewer’s device. The app reads simulated BirdNET predictions from CSV and runs no classifier.

## What has been verified

| ProjeX task | Production evidence |
| --- | --- |
| TS3363 · Playback | All three synthetic clips played and rendered spectrograms in Chrome. |
| TS3364 · Decisions | The sample CSV contains one decision of each kind, with 22 ordered fields and no flagged leaks. |
| TS3365 · Retrieval | Supabase returned all three reviews after browser storage was cleared and the page reloaded. |

## TS3365 real-sample verification · 31 December 2026

The permitted batch contained 25 audio files, 25 manifest rows and 25 local acoustic-only BirdNET predictions. Chrome verified playback and nonblank spectrograms for CLIP_001, CLIP_012 and CLIP_024.

The deployed importer rejected all 25 original rows because it flagged the word “place” in a handling prohibition. Production passed with a local copy that reworded only that clause. The patched build accepted the unmodified manifest with no skips or warnings. The regression suite checks that sensitive suffixes and other fields still trigger rejection.

Production saved one automated Uncertain record for CLIP_001, retrieved it from Supabase after local storage was cleared, and exported 22 ordered fields with zero detected leaks. The proof and CSV stay outside Git. Exclude session `TS3365_E2E_VERIFY` and reviewer `R_QA` from Task 4, even when the source clip is evaluation-eligible. Human review of the full batch is separate.

### Repeat the real-sample check

Keep the permitted inputs in the sibling `../ASIP_Sample_Workspace/` folder with `audio/`, the original Task 2 manifest and matched predictions. Use Chrome. From the repository root run `npm run build`, then `npx vite preview --port 4183 --strictPort`. In another PowerShell terminal run the following.

```powershell
$env:REVIEW_URL = "http://localhost:4183/"
node scripts/verify_real_samples.mjs
```

The default check only reads inputs and tests playback. For a cloud-enabled build, `--save-qa` upserts the single QA row and saves `TS3365_post_reload_proof.png` and `TS3365_export_check.csv` in the sibling folder. The optional `--compat` flag requires a separate `TS3365_compat_manifest.csv` and verifies that only the handling prohibition was reworded. Omit it when testing the fix.

Exclude synthetic rows and automated test timings from Task 4 accuracy and reviewer-speed estimates.

## Four-step evaluator walkthrough

1. Open the app, keep a unique session ID, enter a pseudonym and choose **Launch Synthetic Demo Mode (3 Clips)**.
2. Press Space or Play. Click the spectrogram to seek. R restarts, L loops. Try a new frequency range, palette and dB floor.
3. Select Confirm for the whistle, Correct/Reject with No Target Call / Noise Only for rain, and Uncertain for overlapping chirps. Use 1, 2 or 3 and Save & Next after each. Enter saves outside text controls. The timer pauses in hidden tabs.
4. Reload, open Records, filter to your session and demo mode, then export CSV or JSON through the privacy audit. Amber means records are local. Green indicates successful database sync. Synthetic rows are excluded from evaluation.

## Permitted Task 2 batch

Keep the workspace outside Git. Review the usage permissions and redact all metadata before intake. Rename 20–30 audio files to CLIP_001.mp3 through CLIP_030.mp3 or equivalent supported extensions. Use Folder, Files or drag multiple files. Local audio is decoded in the browser with temporary object URLs. Re-select it after reloading. No audio is uploaded.

Load Smriti’s `TS3361_Updated_Provenance_and_Readiness_Manifest_Smriti.csv` as Manifest and optionally `Task3_BirdNET_Predictions_Matched.csv` as Predictions. Use one row per clip ID. The prediction CSV overrides matching prediction fields. See [aliases](src/lib/csvUtils.js). Resolve skipped rows and missing files before assessment. Audio alone creates unavailable, excluded references. A manifest defaults to Checked if status is missing, so confirm all reference statuses with the curator. Uncertain and Unavailable references are excluded.

## Standard and blind review

Use Standard mode for reviewer one. To revise a row, reopen the same session, mode and reviewer with the same input files and select the clip.

For Task 4, reviewer two uses the same session ID with a different pseudonym and Blind Re-Label. Pick 10% or 20% with at least three clips. The subset is evenly spaced by sorted ID. Keep predictions hidden. Export after completion and join on session and clip. Keep reviewers separate until both finish. Blind mode is a UI aid. Use separate browser profiles and avoid opening prior exports.

## Privacy and storage

Use only clip IDs and acoustic observations. Never include recording places, coordinates, paths or filenames in any value. The importer drops disallowed headers, including substring matches, with narrow exceptions for the required source_platform and simulated_flag names. The scanner checks notes and other text for coordinate patterns and sensitive terms. Valid timestamps and numeric confidence are typed separately. Review all free text manually because place names cannot be reliably inferred. Reference values stay masked during review. CSV and JSON include them for analysis.

The supplied prototype RLS permits public select, insert and update. Anyone with the public client key can read or change these rows directly. Use only non-sensitive redacted records. The public repository contains the app code. Supabase policies control access to review records. Browser storage retains records under `asip_review_records_v1`. Offline writes retry on reconnect, refresh, opening Records or saving again. Wait for sync before clearing storage.

## Development and verification

Use Node 22.12+ or 24 and Chrome. Run the following commands from the repository root.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. In a second terminal, run the checks below. The browser test overwrites the sample CSV and screenshots, so preserve submission evidence before rerunning it.

```sh
npm test
npm run build
npm run test:browser
node scripts/offline.mjs
```

Without configuration the app runs locally. For cloud operation apply [schema.sql](supabase/schema.sql) to a dedicated Supabase project and verify the table, unique index, RLS and three policies with [verify.sql](supabase/verify.sql). Copy .env.example to .env.local and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY using the project URL and public anon key only. Restart Vite. Never put service credentials in client variables.

Deploy as Vite on Vercel with the same two variables, build command `npm run build` and output `dist`. Set REVIEW_URL to the production HTTPS URL before running `npm run test:browser` for the live check. This writes three synthetic reviews, clears the isolated test browser’s storage before reload and refreshes the sample CSV and local evidence. The offline test uses a simulated endpoint.

## Task 4 export in order

| Field | Meaning |
| --- | --- |
| session_id | Batch ID |
| clip_id | Anonymised clip or demo ID |
| reviewer_id | Reviewer pseudonym |
| review_mode | standard, blind_relabel or demo |
| target_species | Target taxon |
| reference_label | Curated answer |
| reference_label_status | Reference quality |
| reference_label_source | Basis for reference |
| included_in_eval_set | Evaluation eligibility |
| predicted_label | Imported prediction |
| predicted_confidence | Fraction or blank |
| model_baseline | Simulated baseline |
| reviewer_decision | Confirm, Correct/Reject or Uncertain |
| corrected_label | Required for correction |
| reviewer_notes | Optional acoustic evidence |
| time_taken_sec | Active seconds to hundredths |
| source_platform | Public source or synthesis |
| source_catalog_id | Catalogue identifier |
| licence_basis | Permission basis |
| substitute_flag | Substitute or demo declaration |
| created_at | Creation timestamp |
| updated_at | Last revision timestamp |
