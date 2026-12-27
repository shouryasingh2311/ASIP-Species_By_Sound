export const headers =
  "session_id,clip_id,reviewer_id,review_mode,target_species,reference_label,reference_label_status,reference_label_source,included_in_eval_set,predicted_label,predicted_confidence,model_baseline,reviewer_decision,corrected_label,reviewer_notes,time_taken_sec,source_platform,source_catalog_id,licence_basis,substitute_flag,created_at,updated_at".split(
    ",",
  );
export const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
// The required source_platform and simulated_flag names contain the substring lat.
const banned =
  "latitude longitude lat lon lng gps coord location site place village district state region locality reserve sanctuary park habitat original_filename filepath webkitrelativepath".split(
    " ",
  );
export const forbidden = (k) =>
  !["sourceplatform", "simulatedflag"].includes(norm(k)) &&
  banned.some((w) => norm(k).includes(norm(w)));
export const validId = (s) => /^CLIP_\d{3}$/i.test(s);
export function audioId(name) {
  const stem = name.replace(
    /\.(mp3|wav|flac|ogg|m4a|aac|opus|aiff|webm)$/i,
    "",
  );
  return stem !== name && validId(stem) ? stem.toUpperCase() : null;
}
export const scanTextForLeaks = (s) =>
  /-?\d{1,2}\.\d{3,}|°|https?:|\\|[\w-]+\.(mp3|wav|flac|ogg|m4a)\b|\b(latitude|longitude|lat|lon|lng|gps|coord\w*|location|site|place|village|district|state|region|locality|reserve|sanctuary|park|habitat|original[_ ]filename|filepath|webkitrelativepath)\b/i.test(
    s,
  );
export function auditExport(rows) {
  const errors = [];
  let complete = 22;
  for (const r of rows) {
    const id = /^(CLIP|DEMO)_\d{3}$/.test(r.clip_id) ? r.clip_id : "Invalid ID";
    complete = Math.min(
      complete,
      headers.filter((k) => Object.hasOwn(r, k)).length,
    );
    if (id === "Invalid ID") errors.push(id);
    for (const [k, v] of Object.entries(r)) {
      if (forbidden(k) || !headers.includes(k))
        errors.push(id + " · disallowed column");
      else if (
        ["created_at", "updated_at"].includes(k) &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(
          v,
        ) &&
        Number.isFinite(Date.parse(v))
      )
        continue;
      else if (
        k === "predicted_confidence" &&
        /^(0(\.\d{1,4})?|1(\.0{1,4})?)$/.test(v)
      )
        continue;
      else if (
        (typeof v === "object" && v !== null) ||
        (typeof v === "string" && (scanTextForLeaks(v) || /^\s*[=+@-]/.test(v)))
      )
        errors.push(id + " · " + k + " flagged (redacted)");
    }
  }
  return {
    complete,
    errors,
    ok: rows.length > 0 && complete === 22 && !errors.length,
  };
}
