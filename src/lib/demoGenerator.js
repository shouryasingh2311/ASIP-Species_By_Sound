import { defaults } from "./csvUtils.js";
export const demoFlag = "SYNTHETIC DEMO TONE — WORKFLOW TEST ONLY";
function synth(i) {
  const rate = 44100,
    n = 6 * rate,
    b = new ArrayBuffer(44 + n * 2),
    v = new DataView(b);
  const tag = (o, s) =>
    [...s].forEach((c, j) => v.setUint8(o + j, c.charCodeAt()));
  tag(0, "RIFF");
  tag(8, "WAVEfmt ");
  tag(36, "data");
  for (const [o, x] of [
    [4, 36 + n * 2],
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, n * 2],
  ])
    v.setUint32(o, x, true);
  for (const [o, x] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    v.setUint16(o, x, true);
  let floor = 0;
  const sin = (x) => Math.sin(2 * Math.PI * x);
  function call(t, f) {
    const u = t % 0.86;
    return u < 0.36
      ? sin(u / 0.72) ** 2 * sin(f * u + (950 * u * u) / 0.36)
      : 0;
  }
  for (let j = 0; j < n; j++) {
    const t = j / rate,
      w = 2 * Math.random() - 1;
    floor = 0.96 * floor + 0.04 * w;
    const x =
      i === 0
        ? 0.55 * call(t, 2200) + 0.13 * floor
        : i === 1
          ? 0.15 * w +
            0.4 * floor +
            0.09 * sin(190 * t + 30 * sin(0.6 * t)) +
            0.05 * sin(360 * t)
          : 0.22 * w + 0.042 * (call(t, 2600) + call(t + 0.12, 3400));
    v.setInt16(44 + 2 * j, 32767 * x * Math.min(1, t * 60, (6 - t) * 60), true);
  }
  return new Blob([b], { type: "audio/wav" });
}
export function demo() {
  return [0.89, 0.62, 0.41].map((predicted_confidence, i) => ({
    ...defaults,
    clip_id: "DEMO_00" + (i + 1),
    blob: synth(i),
    target_species: "Synthetic Demo Bird A",
    reference_label:
      i === 1 ? "Non-Target / Background Noise" : "Synthetic Demo Bird A",
    reference_label_status: "Synthetic Demo",
    reference_label_source: "Synthetic generator",
    included_in_eval_set: false,
    predicted_label: "Synthetic Demo Bird A",
    predicted_confidence,
    substitute_flag: demoFlag,
    source_platform: "In-memory synthesis",
    licence_basis: "Synthetic workflow test",
    model_baseline: "Mock BirdNET-Analyzer",
  }));
}
