import { useEffect, useState } from "react";
import { cached, sync } from "./lib/supabaseClient";
import { demo } from "./lib/demoGenerator";
import HeaderBar from "./components/HeaderBar";
import SessionIntake from "./components/SessionIntake";
import ClipSidebar from "./components/ClipSidebar";
import SpectrogramViewer from "./components/SpectrogramViewer";
import PredictionCard from "./components/PredictionCard";
import DecisionPanel from "./components/DecisionPanel";
import RecordsDrawer from "./components/RecordsDrawer";
export default function App() {
  const [session, S] = useState(),
    [index, I] = useState(0),
    [drawer, D] = useState(false),
    [rows, R] = useState(cached),
    [cloud, C] = useState(false),
    [busy, B] = useState(false),
    [toast, T] = useState("");
  async function refresh(row) {
    const result = await sync(row);
    R(result.rows);
    C(result.cloud);
    return result;
  }
  useEffect(() => {
    const run = () => refresh().catch(() => C(false)),
      off = () => C(false);
    run();
    window.addEventListener("online", run);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", run);
      window.removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => T(""), 3600);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const clips = session?.clips,
    clip = clips?.[index],
    blind = session?.review_mode === "blind_relabel";
  const matches = (r) =>
    session &&
    ["session_id", "reviewer_id", "review_mode"].every(
      (k) => r[k] === session[k],
    );
  const done = new Map(
    rows
      .filter((r) => matches(r) && clips.some((c) => c.clip_id === r.clip_id))
      .map((r) => [r.clip_id, r]),
  );
  function start(s, i = 0) {
    S(s);
    I(i);
    D(false);
  }
  async function save(row) {
    if (busy) return;
    B(true);
    try {
      const result = await refresh(row);
      const visited = new Set(
        result.rows.filter(matches).map((r) => r.clip_id),
      );
      const next = clips
        .map((_, i) => (i + index + 1) % clips.length)
        .find((i) => !visited.has(clips[i].clip_id));
      T(
        row.clip_id +
          (result.cloud ? " saved to Supabase" : " saved locally") +
          (next == null ? " · Review complete" : ""),
      );
      if (next != null) I(next);
    } catch {
      T("Save failed. Check browser storage.");
    } finally {
      B(false);
    }
  }
  function load(r) {
    const list = r.review_mode === "demo" ? demo() : matches(r) ? clips : null;
    const i = list?.findIndex((c) => c.clip_id === r.clip_id);
    if (i == null || i < 0)
      return T("Reopen the matching session with its local clips first.");
    start(
      {
        session_id: r.session_id,
        reviewer_id: r.reviewer_id,
        review_mode: r.review_mode,
        clips: list,
        hide: r.review_mode === "blind_relabel",
      },
      i,
    );
  }
  return (
    <>
      <HeaderBar
        mode={session?.review_mode}
        cloud={cloud}
        reset={() => !busy && start(null)}
        open={() => {
          if (!busy) {
            D(true);
            refresh().catch(() => C(false));
          }
        }}
      />
      {!session ? (
        <SessionIntake start={start} />
      ) : (
        <main>
          <div className="row mb-4">
            <button disabled={busy} onClick={() => start(null)}>
              ← Sessions
            </button>
            <code>
              {session.session_id} / {session.reviewer_id}
            </code>
            <div className="grow" />
            <p>Space · Play &nbsp; R · Restart &nbsp; L · Loop</p>
          </div>
          <div className="desk">
            <ClipSidebar
              clips={clips}
              done={done}
              index={index}
              jump={(i) => !busy && I(i)}
            />
            <div className="space-y-4 min-w-0">
              <SpectrogramViewer
                key={clip.clip_id}
                clip={clip}
                blocked={drawer}
              />
              <PredictionCard clip={clip} hide={session.hide} />
            </div>
            <DecisionPanel
              key={[
                session.session_id,
                session.reviewer_id,
                session.review_mode,
                clip.clip_id,
                done.get(clip.clip_id)?.updated_at,
              ].join("/")}
              clip={clip}
              prior={done.get(clip.clip_id)}
              session={session}
              save={save}
              blocked={busy || drawer}
            />
          </div>
        </main>
      )}
      {drawer && (
        <RecordsDrawer
          initial={session?.session_id}
          rows={blind ? rows.filter(matches) : rows}
          close={() => D(false)}
          load={load}
        />
      )}
      {toast && <div role="status">{toast}</div>}
    </>
  );
}
