const N = 1024;
const windowing = Float32Array.from(
  { length: N },
  (_, j) => 0.5 - 0.5 * Math.cos((2 * Math.PI * j) / (N - 1)),
);
function fft(x, y) {
  for (let i = 1, j = 0; i < N; i++) {
    let b = N >> 1;
    while (j & b) {
      j ^= b;
      b >>= 1;
    }
    j ^= b;
    if (i < j) [x[i], x[j]] = [x[j], x[i]];
  }
  for (let m = 2; m <= N; m *= 2) {
    const a = Math.cos((-2 * Math.PI) / m),
      b = Math.sin((-2 * Math.PI) / m);
    for (let i = 0; i < N; i += m) {
      let c = 1,
        s = 0;
      for (let j = i; j < i + m / 2; j++) {
        const k = j + m / 2,
          re = c * x[k] - s * y[k],
          im = s * x[k] + c * y[k];
        x[k] = x[j] - re;
        y[k] = y[j] - im;
        x[j] += re;
        y[j] += im;
        const next = c * a - s * b;
        s = c * b + s * a;
        c = next;
      }
    }
  }
}
export async function decode(blob) {
  const ctx = new AudioContext();
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer()),
      samples = buf.getChannelData(0);
    const hop = Math.max(256, Math.ceil(samples.length / 1200)),
      cols = [];
    let peak = -Infinity;
    const x = new Float32Array(N),
      y = new Float32Array(N);
    for (let i = 0; i < samples.length; i += hop) {
      for (let j = 0; j < N; j++) x[j] = (samples[i + j] || 0) * windowing[j];
      y.fill(0);
      fft(x, y);
      const col = new Float32Array(N / 2);
      for (let j = 0; j < col.length; j++) {
        col[j] = 20 * Math.log10(Math.hypot(x[j], y[j]) + 1e-10);
        peak = Math.max(peak, col[j]);
      }
      cols.push(col);
    }
    return {
      cols,
      peak,
      nyquist: buf.sampleRate / 2000,
      duration: buf.duration,
    };
  } finally {
    await ctx.close();
  }
}
const ramps = {
  Magma: [
    "000004",
    "1c1044",
    "51127c",
    "842681",
    "b73779",
    "e75263",
    "fb8861",
    "fec287",
    "fcfdbf",
  ],
  Viridis: ["440154", "3b528b", "21918c", "5ec962", "fde725"],
  Grayscale: ["000000", "ffffff"],
};
const tables = {};
for (const [key, colors] of Object.entries(ramps)) {
  const rgb = colors.map((h) => h.match(/../g).map((c) => parseInt(c, 16)));
  tables[key] = Array.from({ length: 256 }, (_, i) => {
    const p = (i / 255) * (rgb.length - 1),
      j = Math.floor(p);
    return rgb[j]
      .map((v, k) => v + ((rgb[j + 1]?.[k] ?? v) - v) * (p - j))
      .concat(255);
  });
}
export function paint(canvas, { cols, peak, nyquist }, max, floor, map) {
  const w = (canvas.width = cols.length),
    h = (canvas.height = 512),
    ctx = canvas.getContext("2d"),
    img = ctx.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    const bin = Math.floor(((511 - j) * max) / nyquist);
    for (let i = 0; i < w; i++) {
      const v = Math.max(0, 1 + (cols[i][bin] - peak) / -floor);
      img.data.set(tables[map][Math.round(v * 255)], 4 * (j * w + i));
    }
  }
  ctx.putImageData(img, 0, 0);
}
