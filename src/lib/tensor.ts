export const EPS = 1e-8;

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function zeros(n: number): number[] {
  return Array.from({ length: n }, () => 0);
}

export function zeros2(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => zeros(cols));
}

export function randn(rng: () => number): number {
  const u = Math.max(rng(), EPS);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function randomMatrix(
  rows: number,
  cols: number,
  rng: () => number,
  scale = 0.4,
): number[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => (rng() * 2 - 1) * scale),
  );
}

export function addVec(a: number[], b: number[]): number[] {
  return a.map((x, i) => x + b[i]!);
}

export function scaleVec(a: number[], s: number): number[] {
  return a.map((x) => x * s);
}

export function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
}

export function norm(a: number[]): number {
  return Math.sqrt(dot(a, a) + EPS);
}

export function cosine(a: number[], b: number[]): number {
  return dot(a, b) / (norm(a) * norm(b));
}

export function mean(a: number[]): number {
  return a.reduce((s, x) => s + x, 0) / a.length;
}

export function variance(a: number[]): number {
  const m = mean(a);
  return a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length;
}

export function softmax(logits: number[], temperature = 1): number[] {
  const t = Math.max(temperature, EPS);
  const scaled = logits.map((x) => x / t);
  const m = Math.max(...scaled);
  const exps = scaled.map((x) => Math.exp(x - m));
  const z = exps.reduce((s, x) => s + x, 0);
  return exps.map((x) => x / z);
}

export function matVec(m: number[][], v: number[]): number[] {
  return m.map((row) => dot(row, v));
}

export function matMul(a: number[][], b: number[][]): number[][] {
  const n = a.length;
  const k = b[0]!.length;
  const out = zeros2(n, k);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < k; j++) {
      let s = 0;
      for (let t = 0; t < b.length; t++) s += a[i]![t]! * b[t]![j]!;
      out[i]![j] = s;
    }
  }
  return out;
}

export function transpose(m: number[][]): number[][] {
  const rows = m.length;
  const cols = m[0]!.length;
  const out = zeros2(cols, rows);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) out[j]![i] = m[i]![j]!;
  }
  return out;
}

export function gelu(x: number): number {
  return 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3)));
}

export function silu(x: number): number {
  return x / (1 + Math.exp(-x));
}

export function layerNorm(x: number[], gamma?: number[], beta?: number[]): number[] {
  const m = mean(x);
  const v = variance(x);
  const inv = 1 / Math.sqrt(v + EPS);
  return x.map((val, i) => {
    const n = (val - m) * inv;
    const g = gamma?.[i] ?? 1;
    const b = beta?.[i] ?? 0;
    return g * n + b;
  });
}

export function rmsNorm(x: number[], gamma?: number[]): number[] {
  const rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length + EPS);
  return x.map((val, i) => val * ((gamma?.[i] ?? 1) / rms));
}

export type AttentionResult = {
  scores: number[][];
  weights: number[][];
  output: number[][];
};

export function scaledDotProductAttention(
  Q: number[][],
  K: number[][],
  V: number[][],
  causal: boolean,
): AttentionResult {
  const seq = Q.length;
  const dk = Q[0]!.length;
  const scale = 1 / Math.sqrt(dk);
  const scores = zeros2(seq, seq);
  for (let i = 0; i < seq; i++) {
    for (let j = 0; j < seq; j++) {
      let s = dot(Q[i]!, K[j]!) * scale;
      if (causal && j > i) s = Number.NEGATIVE_INFINITY;
      scores[i]![j] = s;
    }
  }
  const weights = scores.map((row) => {
    if (row.every((x) => !Number.isFinite(x))) return row.map(() => 0);
    const finite = row.map((x) => (Number.isFinite(x) ? x : -1e9));
    return softmax(finite);
  });
  const dv = V[0]!.length;
  const output = zeros2(seq, dv);
  for (let i = 0; i < seq; i++) {
    for (let d = 0; d < dv; d++) {
      let s = 0;
      for (let j = 0; j < seq; j++) s += weights[i]![j]! * V[j]![d]!;
      output[i]![d] = s;
    }
  }
  return { scores, weights, output };
}

export function applyCausalMask(scores: number[][]): number[][] {
  return scores.map((row, i) =>
    row.map((v, j) => (j > i ? Number.NEGATIVE_INFINITY : v)),
  );
}

/** RoPE: rotate consecutive pairs of a vector by m * theta. */
export function rope(vec: number[], position: number, base = 10000): number[] {
  const out = vec.slice();
  const half = Math.floor(vec.length / 2);
  for (let i = 0; i < half; i++) {
    const theta = position / base ** (2 * i / vec.length);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const a = vec[2 * i]!;
    const b = vec[2 * i + 1]!;
    out[2 * i] = a * cos - b * sin;
    out[2 * i + 1] = a * sin + b * cos;
  }
  return out;
}

export function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "−∞";
  const v = Math.abs(n) < 0.005 && n !== 0 ? n.toExponential(1) : n.toFixed(digits);
  return v.replace("-", "−");
}

export function heat(t: number): string {
  const x = clamp(t, 0, 1);
  const ink = [26, 24, 36];
  const mid = [109, 92, 255];
  const gold = [224, 122, 61];
  const from = x < 0.5 ? ink : mid;
  const to = x < 0.5 ? mid : gold;
  const u = x < 0.5 ? x * 2 : (x - 0.5) * 2;
  const r = Math.round(from[0]! + (to[0]! - from[0]!) * u);
  const g = Math.round(from[1]! + (to[1]! - from[1]!) * u);
  const b = Math.round(from[2]! + (to[2]! - from[2]!) * u);
  return `rgb(${r}, ${g}, ${b})`;
}

export function sampleCategorical(probs: number[], rng: () => number): number {
  let r = rng();
  for (let i = 0; i < probs.length; i++) {
    r -= probs[i]!;
    if (r <= 0) return i;
  }
  return probs.length - 1;
}
