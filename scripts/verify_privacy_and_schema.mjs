import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  audioId,
  auditExport,
  headers,
  forbidden,
} from "../src/lib/privacyGuard.js";
import { parseCSV, serialize } from "../src/lib/csvUtils.js";
const expected =
  "session_id,clip_id,reviewer_id,review_mode,target_species,reference_label,reference_label_status,reference_label_source,included_in_eval_set,predicted_label,predicted_confidence,model_baseline,reviewer_decision,corrected_label,reviewer_notes,time_taken_sec,source_platform,source_catalog_id,licence_basis,substitute_flag,created_at,updated_at";
const stripped = [
  "latitude",
  "longitude",
  "site_name",
  "district",
  "original_filename",
];
const parsed = parseCSV(
  "Clip ID,Species,Label Status," +
    stripped.join(",") +
    "\nclip_001,Bird,Uncertain,a,b,c,d,e",
);
assert.deepEqual(parsed.stripped, stripped);
const r = parsed.rows.get("CLIP_001");
assert.equal(r.target_species, "Bird");
assert.equal(r.included_in_eval_set, false);
for (const k of stripped) assert(!Object.hasOwn(r, k));
assert.equal(audioId("XC123_Munnar.mp3"), null);
assert.equal(audioId("CLIP_001.mp3"), "CLIP_001");
assert.equal(audioId("CLIP_001.other.wav"), null);
const row = Object.fromEntries(headers.map((k) => [k, ""]));
Object.assign(row, { clip_id: "CLIP_001", reviewer_notes: "rain at 3.5s" });
assert(auditExport([row]).ok);
for (const extra of [
  { reviewer_notes: "12.3456" },
  { site_name: "x" },
  { reviewer_notes: "near village" },
  { target_species: "-12.456" },
])
  assert(!auditExport([{ ...row, ...extra }]).ok);
assert.equal(serialize([row]).split("\r\n")[0], expected);
const sql = readFileSync(
  new URL("../supabase/schema.sql", import.meta.url),
  "utf8",
);
const columns = sql
  .split("public.review_records (")[1]
  .split("\n);")[0]
  .trim()
  .split("\n")
  .map((l) => l.trim().split(" ")[0]);
assert.deepEqual(columns, ["id", ...expected.split(",")]);
assert(!columns.some(forbidden));
console.log(
  "PASS privacy, filename filtering, GPS rejection, SQL and exact CSV schema",
);

// A prohibition in handling guidance isn't a recording detail.
const guidance =
  "Local audio only; attribute recordist; CC terms apply; no raw audio or place details in ProjeX/GitHub";
const batch = parseCSV(
  [
    "Clip ID,Handling Limits,Reference Label",
    ...Array.from(
      { length: 25 },
      (_, i) =>
        "CLIP_" + String(i + 1).padStart(3, "0") + "," + guidance + ",Bird",
    ),
  ].join("\n"),
);
assert.equal(batch.rows.size, 25);
assert.deepEqual(batch.stripped, []);
assert.equal(batch.rejected, 0);
assert.match(batch.rows.get("CLIP_001").handling_limits, /attribute recordist/);
for (const value of [
  guidance + " near village",
  "site A",
  "12.3456",
  "place details: example",
]) {
  assert.equal(parseCSV("id,handling\nCLIP_001," + value).rejected, 1);
}
assert.equal(parseCSV("id,species\nCLIP_001," + guidance).rejected, 1);
assert(!auditExport([{ ...row, reviewer_notes: guidance }]).ok);
console.log("PASS handling guidance, sensitive suffixes and field isolation");
