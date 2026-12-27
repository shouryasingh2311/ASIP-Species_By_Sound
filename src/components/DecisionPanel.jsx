import { useEffect, useState } from "react";
import { headers, auditExport, scanTextForLeaks } from "../lib/privacyGuard";
export const decisions = ["Confirm", "Correct/Reject", "Uncertain"];
export default function DecisionPanel({ clip, session, prior, save, blocked }) {
  const [decision, D] = useState(prior?.reviewer_decision || ""),
    [notes, N] = useState(prior?.reviewer_notes || ""),
    [fix, F] = useState(prior?.corrected_label || ""),
    [elapsed, T] = useState(0),
    [pause, P] = useState(false),
    [error, E] = useState("");
  useEffect(() => {
    if (pause) return;
    let start = document.hidden ? null : performance.now();
    function tick() {
      const now = performance.now();
      if (start !== null) {
        const delta = now - start;
        T((t) => t + delta);
      }
      start = document.hidden ? null : now;
    }
    const id = setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      tick();
    };
  }, [pause]);
  const now = new Date().toISOString(),
    correct = decision === decisions[1];
  const data = {
    ...session,
    ...clip,
    reviewer_decision: decision,
    corrected_label: correct ? fix.trim() : "",
    reviewer_notes: notes.trim(),
    time_taken_sec: +(elapsed / 1000).toFixed(2),
    created_at: prior?.created_at || now,
    updated_at: now,
  };
  const row = Object.fromEntries(headers.map((k) => [k, data[k]]));
  function submit() {
    if (!decision || (correct && !fix.trim()))
      return E("Choose a decision and supply any required correction.");
    if (scanTextForLeaks(notes) || !auditExport([row]).ok)
      return E(
        "Privacy check failed. Remove sensitive text or unsafe prefixes.",
      );
    save(row);
  }
  useEffect(() => {
    function key(e) {
      if (
        blocked ||
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
      )
        return;
      if (/^[123]$/.test(e.key)) D(decisions[e.key - 1]);
      if (e.key === "Enter" && e.target.tagName !== "SUMMARY") {
        e.preventDefault();
        submit();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <section>
      <div className="row justify-between">
        <h2>Decision</h2>
        <button onClick={() => P(!pause)}>
          <code>{(elapsed / 1000).toFixed(1)}s</code>
          {pause ? "Resume" : "Pause Timer"}
        </button>
      </div>
      {decisions.map((d, i) => (
        <button
          key={d}
          aria-pressed={decision === d}
          onClick={() => D(d)}
          className={"choice " + ["green", "rose", "amber"][i]}
        >
          <code>{i + 1}</code>
          {d}
        </button>
      ))}
      {correct && (
        <>
          <label>
            Corrected label
            <input required value={fix} onChange={(e) => F(e.target.value)} />
          </label>
          {[
            "No Target Call / Noise Only",
            "Other Species",
            "Overlapping / Non-Target",
          ].map((x) => (
            <button className="chip" key={x} onClick={() => F(x)}>
              {x}
            </button>
          ))}
        </>
      )}
      <label className="block mt-4">
        Reviewer notes
        <textarea rows="3" value={notes} onChange={(e) => N(e.target.value)} />
      </label>
      <p>
        Evidence note (e.g., faint chirp at 3.5s, rain noise). Never enter
        location names or GPS.
      </p>
      <details>
        <summary>Provenance preview · 22 fields</summary>
        <pre>
          {JSON.stringify(
            {
              ...row,
              target_species:
                row.target_species === row.reference_label || session.hide
                  ? "[hidden]"
                  : row.target_species,
              reference_label: "[hidden]",
              ...(session.hide
                ? {
                    predicted_label: "[hidden]",
                    predicted_confidence: "[hidden]",
                  }
                : {}),
            },
            null,
            2,
          )}
        </pre>
      </details>
      {error && <p role="alert">{error}</p>}
      <button disabled={blocked} className="primary w-full" onClick={submit}>
        Save & Next ↵
      </button>
    </section>
  );
}
