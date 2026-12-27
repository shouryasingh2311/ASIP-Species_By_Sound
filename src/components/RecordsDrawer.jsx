import { useState } from "react";
import PrivacyAuditModal from "./PrivacyAuditModal";
export default function RecordsDrawer({ rows, close, load, initial }) {
  const [session, S] = useState(initial || ""),
    [mode, M] = useState(""),
    [audit, A] = useState(false);
  const selected = rows.filter(
    (r) =>
      (!session || r.session_id === session) &&
      (!mode || r.review_mode === mode),
  );
  return (
    <div className="overlay">
      <section className="drawer">
        <button className="float-right" onClick={close}>
          Close
        </button>
        <h2>Saved records</h2>
        <div className="row my-4">
          <select
            aria-label="Session filter"
            value={session}
            onChange={(e) => S(e.target.value)}
          >
            <option value="">All Sessions</option>
            {[...new Set(rows.map((r) => r.session_id))].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select aria-label="Mode filter" onChange={(e) => M(e.target.value)}>
            <option value="">All</option>
            {["standard", "blind_relabel", "demo"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {["CSV", "JSON"].map((x) => (
            <button key={x} disabled={!selected.length} onClick={() => A(true)}>
              Export {x}
            </button>
          ))}
        </div>
        <table>
          <thead>
            <tr>
              {[
                "Clip ID",
                "Mode",
                "Reviewer",
                "Decision",
                "Corrected label",
                "Time (s)",
                "Updated at",
                "",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {selected.map((r, i) => (
              <tr key={i}>
                <td>{r.clip_id}</td>
                <td>{r.review_mode}</td>
                <td>{r.reviewer_id}</td>
                <td>{r.reviewer_decision}</td>
                <td>{r.corrected_label}</td>
                <td>{r.time_taken_sec}</td>
                <td>{new Date(r.updated_at).toLocaleString()}</td>
                <td>
                  <button onClick={() => load(r)}>Load Clip</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!selected.length && <p>No records in this selection.</p>}
        {audit && <PrivacyAuditModal rows={selected} close={() => A(false)} />}
      </section>
    </div>
  );
}
