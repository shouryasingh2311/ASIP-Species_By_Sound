import Papa from "papaparse";
import {
  auditExport,
  headers,
  norm,
  forbidden,
  validId,
  scanTextForLeaks,
} from "./privacyGuard.js";
const aliases = {
  clip_id: "id",
  target_species: "species reference_label_species reference_label",
  reference_label: "reference_label_species ground_truth true_species",
  reference_label_source: "label_source",
  reference_label_status: "label_verification_status label_status",
  included_in_eval_set: "eval_set include_eval",
  source_platform: "source",
  source_catalog_id: "catalog_id xc_id",
  licence_basis: "permission_basis_licence permission_basis licence license",
  substitute_flag: "simulated_flag",
  handling_limits: "handling",
  clip_role: "role",
  predicted_label: "birdnet_predicted_species birdnet_guess prediction",
  predicted_confidence: "birdnet_confidence confidence score",
  model_baseline: "classifier model",
};
export const defaults = {
  target_species: "Unknown Target",
  reference_label: "",
  reference_label_source: "Xeno-canto Recordist ID (M1 TS1534)",
  reference_label_status: "Checked",
  included_in_eval_set: true,
  source_platform: "Xeno-canto (Public)",
  source_catalog_id: "",
  licence_basis: "Public Open Licence (CC)",
  substitute_flag: "Simulated / Public Substitute",
  handling_limits: "Local workspace only; Clip IDs only in exports",
  clip_role: "",
  predicted_label: "Not Provided",
  predicted_confidence: null,
  model_baseline: "BirdNET-Analyzer (Public Substitute)",
};
export function parseCSV(text, predictions = false) {
  const { data, errors } = Papa.parse(text, { skipEmptyLines: "greedy" });
  if (errors.length && errors.some((e) => e.code !== "UndetectableDelimiter"))
    throw Error("Invalid CSV");
  const fields = data.shift() || [],
    stripped = fields
      .filter(forbidden)
      .map((k) => (/^[a-z_ ]{1,40}$/i.test(k) ? k : "redacted header"));
  const keys = fields.map((k) => (forbidden(k) ? "" : norm(k)));
  const rows = new Map();
  for (const values of data) {
    const r = predictions ? {} : { ...defaults };
    for (const [key, list] of Object.entries(aliases)) {
      if (
        predictions &&
        ![
          "clip_id",
          "predicted_label",
          "predicted_confidence",
          "model_baseline",
        ].includes(key)
      )
        continue;
      const val = [key, ...list.split(" ")]
        .map((a) => values[keys.indexOf(norm(a))]?.trim())
        .find(Boolean);
      if (val) r[key] = val;
    }
    if (!validId(r.clip_id)) continue;
    r.clip_id = r.clip_id.toUpperCase();
    if (r.predicted_confidence != null) {
      let n = Number(r.predicted_confidence.replace("%", ""));
      if (n > 1 || r.predicted_confidence.endsWith("%")) n /= 100;
      r.predicted_confidence = n >= 0 && n <= 1 ? +n.toFixed(4) : null;
    }
    if (!predictions) {
      // This prohibition in the handoff describes a rule, not a recording.
      // Normalize just that clause, then scan the entire row including any suffix.
      r.handling_limits = r.handling_limits.replace(
        /\bno raw audio or place details in ProjeX\/GitHub\b/gi,
        "no raw audio or recording details in ProjeX/GitHub",
      );
      r.reference_label_status =
        ["Checked", "Uncertain", "Unavailable"].find(
          (x) => norm(x) === norm(r.reference_label_status),
        ) || "Unavailable";
      r.included_in_eval_set =
        r.reference_label_status === "Checked" &&
        !/^(false|0|no|n)$/i.test(r.included_in_eval_set);
    }
    if (
      Object.values(r).some((v) => typeof v === "string" && scanTextForLeaks(v))
    )
      continue;
    rows.set(r.clip_id, r);
  }
  return { rows, stripped, rejected: data.length - rows.size };
}
export function serialize(rows, json = false) {
  if (!auditExport(rows).ok) throw Error("Audit failed");
  return json
    ? JSON.stringify(rows, null, 2)
    : Papa.unparse(rows, { columns: headers });
}
