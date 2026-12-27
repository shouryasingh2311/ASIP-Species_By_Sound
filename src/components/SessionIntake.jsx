import { useState } from "react";
import { Play, FolderUp, FileSpreadsheet, ArrowRight } from "lucide-react";
import { audioId, scanTextForLeaks } from "../lib/privacyGuard";
import { parseCSV, defaults } from "../lib/csvUtils";
import { demo } from "../lib/demoGenerator";
export default function SessionIntake({ start }) {
  const [session, setSession] = useState(
      "S-" + crypto.randomUUID().slice(0, 6),
    ),
    [reviewer, setReviewer] = useState("R01"),
    [blind, B] = useState(false),
    [hide, H] = useState(true),
    [pct, P] = useState(10);
  const [audio, A] = useState(new Map()),
    [csv, C] = useState({}),
    [warning, W] = useState(""),
    [error, E] = useState("");
  function files(list) {
    const next = new Map(audio);
    let count = 0;
    for (const f of list) {
      const id = audioId(f.name);
      if (id && (!f.type || f.type.startsWith("audio/"))) next.set(id, f);
      else count++;
    }
    A(next);
    W(
      count
        ? "Skipped " +
            count +
            " file(s) with non-anonymised filenames. Rename strictly to CLIP_001..CLIP_030 before loading."
        : "",
    );
  }
  async function load(f, k) {
    if (!f) return;
    try {
      const result = parseCSV(await f.text(), k === "predictions");
      C((old) => ({ ...old, [k]: result }));
      E("");
    } catch {
      C((old) => ({
        ...old,
        [k]: { rows: new Map(), stripped: [], rejected: 1 },
      }));
      E("Check CSV formatting.");
    }
  }
  function launch(test) {
    if (
      ![session, reviewer].every(
        (x) => /^[a-z0-9][a-z0-9_-]{0,39}$/i.test(x) && !scanTextForLeaks(x),
      )
    )
      return E("Use anonymous alphanumeric IDs only.");
    let clips = test
      ? demo()
      : Array.from(csv.manifest?.rows.keys() ?? audio.keys(), (id) => ({
          ...defaults,
          reference_label_status: "Unavailable",
          included_in_eval_set: false,
          clip_id: id,
          ...csv.manifest?.rows.get(id),
          ...csv.predictions?.rows.get(id),
          blob: audio.get(id),
        }));
    if (!clips.length || clips.some((c) => !c.blob))
      return E("Load matching audio for all valid manifest rows.");
    if (!test && blind) {
      if (clips.length < 3)
        return E("Blind review requires at least three clips.");
      const count = Math.max(3, Math.ceil((clips.length * pct) / 100));
      clips = clips
        .sort((a, b) => a.clip_id.localeCompare(b.clip_id))
        .filter(
          (_, i) =>
            Math.floor((i * count) / clips.length) !==
            Math.floor(((i - 1) * count) / clips.length),
        );
    }
    start({
      session_id: session,
      reviewer_id: reviewer,
      review_mode: test ? "demo" : blind ? "blind_relabel" : "standard",
      hide: !test && blind && hide,
      clips,
    });
  }
  return (
    <main className="intake">
      <small>IMPACT X &nbsp; / &nbsp; SPECIES BY SOUND</small>
      <h1>Start a review session</h1>
      <p>Listen to a clip, inspect its spectrogram and record your decision.</p>
      <section className="row mt-6">
        <label className="grow">
          Reviewer ID
          <input
            value={reviewer}
            onChange={(e) => setReviewer(e.target.value)}
          />
        </label>
        <label className="grow">
          Session ID
          <input value={session} onChange={(e) => setSession(e.target.value)} />
        </label>
        <label>
          Review mode
          <select value={+blind} onChange={(e) => B(!!+e.target.value)}>
            <option value="0">Standard</option>
            <option value="1">Blind Re-Label</option>
          </select>
        </label>
        {blind && (
          <div className="row w-full">
            <select
              aria-label="Subset"
              value={pct}
              onChange={(e) => P(+e.target.value)}
            >
              <option value="10">10%</option>
              <option value="20">20%</option>
            </select>
            Minimum 3 clips
            <label>
              <input type="checkbox" checked={hide} onChange={() => H(!hide)} />{" "}
              Hide predictions
            </label>
          </div>
        )}
      </section>
      {[
        error,
        warning,
        ...Object.values(csv).flatMap((c) => [
          c.stripped.length ? "Stripped columns: " + c.stripped.join(", ") : "",
          c.rejected
            ? "Skipped " + c.rejected + " unsafe, duplicate or invalid rows."
            : "",
        ]),
      ].map(
        (s, i) =>
          s && (
            <p key={i} role="alert">
              {s}
            </p>
          ),
      )}
      <div className="grid md:grid-cols-2 gap-5 mt-5">
        <section className="flex flex-col">
          <h2>Local recordings</h2>
          <p>Choose anonymised clips and optional Task 2 data.</p>
          <div
            className="drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              files(e.dataTransfer.files);
            }}
          >
            <FolderUp className="mx-auto mb-2" />
            {audio.size
              ? audio.size + " clips matched"
              : "Drop audio files here"}
            <div className="row justify-center mt-2">
              {["Folder", "Files"].map((x, i) => (
                <label className="btn" key={x}>
                  {x}
                  <input
                    hidden
                    type="file"
                    accept="audio/*"
                    multiple
                    webkitdirectory={i ? undefined : ""}
                    onChange={(e) => files(e.target.files)}
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="row mb-4">
            {["manifest", "predictions"].map((k) => (
              <label key={k} className="btn grow capitalize">
                <FileSpreadsheet />
                {k} {csv[k]?.rows.size ?? "CSV"}
                <input
                  hidden
                  type="file"
                  accept=".csv"
                  onChange={(e) => load(e.target.files[0], k)}
                />
              </label>
            ))}
          </div>
          <button className="primary mt-auto" onClick={() => launch(false)}>
            Start review <ArrowRight />
          </button>
        </section>
        <section className="demo flex flex-col">
          <h2>Synthetic demo</h2>
          <p>Try three six-second examples. No files needed.</p>
          <svg
            viewBox="0 0 360 146"
            className="my-auto w-full"
            aria-hidden="true"
          >
            {Array.from({ length: 119 }, (_, i) => {
              const h =
                2 +
                Math.pow(Math.sin(i * 0.096), 4) *
                  (12 + 45 * Math.sin(i * 0.024)) *
                  (0.35 + 0.65 * Math.abs(Math.sin(i * 76)));
              return (
                <path
                  key={i}
                  d={"M" + (i * 3 + 3) + " " + (73 - h) + "v" + 2 * h}
                  stroke={"hsl(" + (250 + i * 0.55) + " 95% 73%)"}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <p className="mb-4 text-center">
            Whistle &nbsp; · &nbsp; Rain &nbsp; · &nbsp; Overlapping calls
          </p>
          <button onClick={() => launch(true)}>
            <Play />
            Launch Synthetic Demo Mode (3 Clips)
          </button>
        </section>
      </div>
    </main>
  );
}
