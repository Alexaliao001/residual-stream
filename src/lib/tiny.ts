import {
  addVec,
  gelu,
  layerNorm,
  matVec,
  mulberry32,
  randomMatrix,
  rope,
  scaledDotProductAttention,
  softmax,
} from "./tensor";

export const TOY_VOCAB = [
  "<bos>",
  "我",
  "你",
  "猫",
  "狗",
  "很",
  "爱",
  "吃",
  "鱼",
  "的",
  "颜色",
  "是",
  "黑",
  "白",
  "今天",
  "天气",
  "好",
  "。",
] as const;

export const D_MODEL = 8;
export const N_HEADS = 2;
export const D_HEAD = D_MODEL / N_HEADS;

export const Wq = randomMatrix(D_MODEL, D_MODEL, mulberry32(7), 0.55);
export const Wk = randomMatrix(D_MODEL, D_MODEL, mulberry32(11), 0.55);
export const Wv = randomMatrix(D_MODEL, D_MODEL, mulberry32(13), 0.55);
export const Wo = randomMatrix(D_MODEL, D_MODEL, mulberry32(17), 0.4);
export const W1 = randomMatrix(D_MODEL * 2, D_MODEL, mulberry32(19), 0.45);
export const W2 = randomMatrix(D_MODEL, D_MODEL * 2, mulberry32(23), 0.45);

const embedRng = mulberry32(29);
export const EMBEDDINGS: Record<string, number[]> = Object.fromEntries(
  TOY_VOCAB.map((tok) => [
    tok,
    Array.from({ length: D_MODEL }, () => (embedRng() * 2 - 1) * 0.8),
  ]),
);

/** Hand-shaped 2D embeddings for the geometry lab. */
export const EMBED_2D: Record<string, [number, number]> = {
  猫: [0.82, 0.18],
  狗: [0.78, -0.12],
  鱼: [0.55, 0.62],
  我: [-0.7, 0.15],
  你: [-0.62, -0.08],
  爱: [-0.1, 0.72],
  吃: [0.22, 0.55],
  黑: [0.12, -0.78],
  白: [-0.05, -0.7],
  颜色: [0.08, -0.42],
  好: [-0.35, 0.48],
  天气: [-0.48, 0.58],
};

export function greedyTokenize(text: string): string[] {
  const cleaned = text.replace(/\s+/g, "");
  const vocab = [...TOY_VOCAB]
    .filter((t) => t !== "<bos>")
    .sort((a, b) => b.length - a.length);
  const out: string[] = [];
  let i = 0;
  while (i < cleaned.length) {
    const hit = vocab.find((v) => cleaned.startsWith(v, i));
    if (hit) {
      out.push(hit);
      i += hit.length;
    } else {
      out.push(cleaned[i]!);
      i += 1;
    }
  }
  return out.slice(0, 10);
}

export function embedTokens(tokens: string[]): number[][] {
  return tokens.map((t) => (EMBEDDINGS[t] ?? EMBEDDINGS["。"]!).slice());
}

export function projectQKV(xs: number[][], rotary = false) {
  const Q = xs.map((x, i) => {
    const q = matVec(Wq, x);
    return rotary ? rope(q, i) : q;
  });
  const K = xs.map((x, i) => {
    const k = matVec(Wk, x);
    return rotary ? rope(k, i) : k;
  });
  const V = xs.map((x) => matVec(Wv, x));
  return { Q, K, V };
}

export function splitHeads(m: number[][]): number[][][] {
  return Array.from({ length: N_HEADS }, (_, h) =>
    m.map((row) => row.slice(h * D_HEAD, (h + 1) * D_HEAD)),
  );
}

export function concatHeads(heads: number[][][]): number[][] {
  const seq = heads[0]!.length;
  return Array.from({ length: seq }, (_, i) => heads.flatMap((h) => h[i]!));
}

export function attentionBlock(xs: number[][], causal: boolean, rotary = false) {
  const { Q, K, V } = projectQKV(xs, rotary);
  const qh = splitHeads(Q);
  const kh = splitHeads(K);
  const vh = splitHeads(V);
  const headOuts = qh.map((q, h) =>
    scaledDotProductAttention(q, kh[h]!, vh[h]!, causal),
  );
  const concat = concatHeads(headOuts.map((h) => h.output));
  const projected = concat.map((row) => matVec(Wo, row));
  return { Q, K, V, headOuts, projected };
}

export function ffn(x: number[]): number[] {
  const h = matVec(W1, x).map(gelu);
  return matVec(W2, h);
}

export function transformerBlock(xs: number[][], causal = true, rotary = false) {
  const n1 = xs.map((x) => layerNorm(x));
  const attn = attentionBlock(n1, causal, rotary);
  const mid = xs.map((x, i) => addVec(x, attn.projected[i]!));
  const n2 = mid.map((x) => layerNorm(x));
  const ff = n2.map(ffn);
  const out = mid.map((x, i) => addVec(x, ff[i]!));
  return { n1, attn, mid, n2, ff, out };
}

export function unembed(x: number[]): number[] {
  return TOY_VOCAB.map((tok) => {
    const e = EMBEDDINGS[tok]!;
    let s = 0;
    for (let i = 0; i < D_MODEL; i++) s += x[i]! * e[i]!;
    return s;
  });
}

export function nextTokenProbs(stream: number[], temperature: number): number[] {
  return softmax(unembed(stream), temperature);
}
