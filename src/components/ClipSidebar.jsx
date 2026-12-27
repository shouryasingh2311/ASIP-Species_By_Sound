import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
export default function ClipSidebar({ clips, done, index, jump }) {
  const [filter, F] = useState("All");
  return (
    <section>
      <h2>Clip queue</h2>
      <p>
        {done.size} / {clips.length} reviewed
      </p>
      <progress value={done.size} max={clips.length} />
      <select aria-label="Queue filter" onChange={(e) => F(e.target.value)}>
        {["All", "Unreviewed", "Reviewed"].map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <div className="queue">
        {clips.map(({ clip_id: id }, i) =>
          filter === "All" || done.has(id) === (filter === "Reviewed") ? (
            <button
              key={id}
              onClick={() => jump(i)}
              className={i === index ? "active" : ""}
            >
              {done.has(id) ? <CheckCircle2 className="green" /> : <Circle />}
              {id}
            </button>
          ) : null,
        )}
      </div>
    </section>
  );
}
