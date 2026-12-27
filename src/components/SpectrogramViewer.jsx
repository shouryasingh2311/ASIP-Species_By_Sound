import { useEffect, useRef, useState } from "react";
import { Play, Pause, Repeat, RotateCcw } from "lucide-react";
import { decode, paint } from "../lib/spectrogram";
import { demoFlag } from "../lib/demoGenerator";
const stamp = (t) =>
  String(Math.floor(t / 60)).padStart(2, "0") +
  ":" +
  (t % 60).toFixed(1).padStart(4, "0");
export default function SpectrogramViewer({ clip, blocked }) {
  const audio = useRef(),
    canvas = useRef(),
    [data, D] = useState(),
    [floor, F] = useState(-75),
    [band, B] = useState(12),
    [map, M] = useState("Magma"),
    [playing, P] = useState(false),
    [loop, L] = useState(false),
    [time, T] = useState(0),
    [error, E] = useState("");
  const max = Math.min(data?.nyquist || 12, band || Infinity);
  function toggle() {
    const a = audio.current;
    a.paused ? a.play().catch(() => E("Playback unavailable")) : a.pause();
  }
  function restart() {
    audio.current.currentTime = 0;
  }
  useEffect(() => {
    const a = audio.current,
      url = URL.createObjectURL(clip.blob);
    a.src = url;
    let active = true,
      raf;
    decode(clip.blob)
      .then((d) => active && D(d))
      .catch(() => active && E("Cannot decode clip"));
    function tick() {
      T(a.currentTime);
      raf = requestAnimationFrame(tick);
    }
    tick();
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      a.pause();
      a.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [clip]);
  useEffect(() => {
    if (data) paint(canvas.current, data, max, floor, map);
  }, [data, max, floor, map]);
  useEffect(() => {
    function key(e) {
      if (
        blocked ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
      )
        return;
      const fn = { " ": toggle, r: restart, l: () => L((v) => !v) }[
        e.key.toLowerCase()
      ];
      if (fn) {
        e.preventDefault();
        fn();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [blocked]);
  return (
    <section>
      <div className="row">
        <strong className="font-mono text-xl">{clip.clip_id}</strong>
        <span className="pill">
          {clip.substitute_flag === demoFlag
            ? demoFlag
            : "Simulated / Public Substitute (Non-CWS)"}
        </span>
      </div>
      <p className="mt-2">
        Reference · {clip.reference_label_status} &nbsp; / &nbsp; Evaluation ·{" "}
        {clip.included_in_eval_set ? "Included" : "Excluded"}
      </p>
      <audio
        ref={audio}
        loop={loop}
        onPlay={() => P(true)}
        onPause={() => P(false)}
      />
      <div className="plot">
        <canvas
          ref={canvas}
          onClick={(e) => {
            if (data)
              audio.current.currentTime =
                (data.duration * e.nativeEvent.offsetX) / e.target.clientWidth;
          }}
        />
        {data && (
          <>
            <div className="freq">
              {[4, 3, 2, 1, 0].map((i) => (
                <span key={i}>{+((max * i) / 4).toFixed(1)}</span>
              ))}
            </div>
            <div className="times">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i}>{((data.duration * i) / 4).toFixed(1)}s</span>
              ))}
            </div>
            <i style={{ left: (100 * time) / data.duration + "%" }} />
          </>
        )}
        <small>kHz</small>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button
          className="primary"
          aria-label={playing ? "Pause" : "Play"}
          onClick={toggle}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button title="Restart (R)" onClick={restart}>
          <RotateCcw />
        </button>
        <button
          title="Loop (L)"
          className={loop ? "active" : ""}
          onClick={() => L(!loop)}
        >
          <Repeat />
        </button>
        <select
          aria-label="Speed"
          defaultValue="1"
          onChange={(e) => (audio.current.playbackRate = +e.target.value)}
        >
          {[0.5, 0.75, 1, 1.25].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
        <code>
          {stamp(time)} / {stamp(data?.duration || 0)}
        </code>
      </div>
      <div className="row mt-4">
        <select aria-label="Palette" onChange={(e) => M(e.target.value)}>
          {["Magma", "Viridis", "Grayscale"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Frequency"
          defaultValue="12"
          onChange={(e) => B(+e.target.value)}
        >
          <option value="8">0–8 kHz</option>
          <option value="12">0–12 kHz</option>
          <option value="0">Full Nyquist</option>
        </select>
        <label>
          <input
            aria-label="Floor"
            type="range"
            min="-90"
            max="-40"
            value={floor}
            onChange={(e) => F(+e.target.value)}
          />{" "}
          {floor} dB
        </label>
      </div>
    </section>
  );
}
