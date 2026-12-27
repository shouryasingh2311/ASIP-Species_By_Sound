import { auditExport } from "../lib/privacyGuard";
import { serialize } from "../lib/csvUtils";
import { decisions } from "./DecisionPanel";
export default function PrivacyAuditModal({ rows, close }) {
  const { ok, errors, complete } = auditExport(rows);
  function download(json) {
    const url = URL.createObjectURL(
      new Blob([serialize(rows, json)], {
        type: json ? "application/json" : "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "review_records_" +
      (new Set(rows.map((r) => r.session_id)).size === 1
        ? rows[0].session_id
        : "all") +
      "_" +
      new Date().toISOString().slice(0, 10) +
      (json ? ".json" : ".csv");
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="overlay">
      <section role="dialog">
        <button className="float-right" onClick={close}>
          Close
        </button>
        <h2>Privacy audit</h2>
        <p>
          {rows.length} records · {complete}/22 columns present
        </p>
        {decisions.map((d) => (
          <div className="my-3" key={d}>
            {d} · {rows.filter((r) => r.reviewer_decision === d).length}
          </div>
        ))}
        {ok ? (
          <p className="green">0 banned columns · 0 GPS patterns detected</p>
        ) : (
          <p role="alert">{errors.join(", ") || "Missing fields"}</p>
        )}
        <div className="row mt-4">
          <button
            className="primary"
            disabled={!ok}
            onClick={() => download(false)}
          >
            Download Redacted CSV
          </button>
          <button disabled={!ok} onClick={() => download(true)}>
            Download JSON
          </button>
        </div>
      </section>
    </div>
  );
}
