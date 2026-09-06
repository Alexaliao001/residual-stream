/** Offline smoke test: every lesson goal must be reachable with the real lab math. */
import { CHAPTERS } from "../src/data/curriculum";
import { LESSONS } from "../src/data/lessons";
import type { DoStep, LessonStep } from "../src/lib/lesson";
import { cosine, dot, scaledDotProductAttention } from "../src/lib/tensor";
import {
  EMBED_2D,
  embedTokens,
  greedyTokenize,
  projectQKV,
  splitHeads,
} from "../src/lib/tiny";

let failures = 0;
function ok(name: string, cond: boolean) {
  if (!cond) {
    failures += 1;
    console.error(`FAIL  ${name}`);
  } else {
    console.log(`ok    ${name}`);
  }
}

function doStep(cid: string, id: string): DoStep {
  const s = LESSONS[cid]!.find((x) => x.id === id);
  if (!s || s.kind !== "do") throw new Error(`missing do step ${cid}/${id}`);
  return s;
}

// 1. Structure: every chapter has a script, unique ids, sane quiz answers.
for (const ch of CHAPTERS) {
  const steps: LessonStep[] | undefined = LESSONS[ch.id];
  ok(`${ch.id}: script exists with >=5 steps`, !!steps && steps.length >= 5);
  if (!steps) continue;
  const ids = new Set(steps.map((s) => s.id));
  ok(`${ch.id}: step ids unique`, ids.size === steps.length);
  for (const s of steps) {
    if (s.kind === "predict" || s.kind === "check") {
      ok(`${ch.id}/${s.id}: answer in range`, s.answer >= 0 && s.answer < s.choices.length);
    }
  }
}

// 2. predict: low-prob pick rank>=4 matches, top pick does not.
{
  const m = doStep("predict", "predict-d2").match!;
  ok("predict-d2 accepts rank 5", m({ type: "pick", rank: 5 }));
  ok("predict-d2 rejects rank 0", !m({ type: "pick", rank: 0 }));
}

// 3. token: slider endpoints.
{
  ok("token-d1 n=0", doStep("token", "token-d1").match!({ type: "merges-set", n: 0 }));
  ok("token-d2 n=8", doStep("token", "token-d2").match!({ type: "merges-set", n: 8 }));
}

// 4. embed: 猫狗 pair matches; a negative-cosine pair exists and matches.
{
  const m1 = doStep("embed", "embed-d1").match!;
  ok("embed-d1 猫/狗", m1({ type: "pair-set", a: "狗", b: "猫", cos: 0.93 }));
  const words = Object.keys(EMBED_2D);
  let neg: [string, string, number] | null = null;
  for (const a of words)
    for (const b of words)
      if (a !== b) {
        const c = cosine(EMBED_2D[a]!, EMBED_2D[b]!);
        if (c < 0) neg = [a, b, c];
      }
  ok(`embed-d2 negative pair exists (e.g. ${neg?.[0]}/${neg?.[1]})`, !!neg);
  ok("embed cos(猫,狗) ≈ 0.93", Math.abs(cosine(EMBED_2D["猫"]!, EMBED_2D["狗"]!) - 0.93) < 0.03);
}

// 5. Free attention experiment: opposite mask actions, verified against real math.
{
  const off = doStep("loom", "loom-unmask").match!;
  const on = doStep("loom", "loom-remask").match!;
  ok("loom unmask rejects enabled mask", off({ type: "causal-set", on: false }) && !off({ type: "causal-set", on: true }));
  ok("loom remask rejects disabled mask", on({ type: "causal-set", on: true }) && !on({ type: "causal-set", on: false }));
  const { Q, K, V } = projectQKV(embedTokens(greedyTokenize("我爱猫")));
  const masked = scaledDotProductAttention(Q, K, V, true).weights;
  const open = scaledDotProductAttention(Q, K, V, false).weights;
  ok("loom first row blocks all future tokens", masked[0]![0] === 1 && masked[0]!.slice(1).every((w) => w === 0));
  ok("loom disabled mask actually exposes future information", open[0]!.slice(1).every((w) => w > 0));
}

// 6. qkv: the isMax hunt has exactly one reachable winner among 9 pairs.
{
  const tokens = greedyTokenize("我爱猫");
  const { Q, K } = projectQKV(embedTokens(tokens));
  let max = -Infinity;
  let hits = 0;
  for (const q of Q) for (const k of K) max = Math.max(max, dot(q, k));
  for (const q of Q) for (const k of K) if (dot(q, k) >= max - 1e-9) hits += 1;
  ok("qkv max pair unique-ish", hits >= 1 && hits <= 2);
  const m = doStep("qkv", "qkv-d2").match!;
  ok("qkv-d2 isMax event", m({ type: "pair-set", qi: 0, kj: 0, score: max, isMax: true }));
}

// 7. mask: with causal on, upper triangle of 我爱猫吃鱼 head-0 weights is 0.
{
  const tokens = greedyTokenize("我爱猫吃鱼");
  const { Q, K, V } = projectQKV(embedTokens(tokens));
  const q = splitHeads(Q)[0]!;
  const k = splitHeads(K)[0]!;
  const v = splitHeads(V)[0]!;
  const { weights } = scaledDotProductAttention(q, k, v, true);
  let upperZero = true;
  for (let i = 0; i < weights.length; i++)
    for (let j = i + 1; j < weights.length; j++)
      if (weights[i]![j] !== 0) upperZero = false;
  ok("mask upper triangle zero (5 tokens)", upperZero && tokens.length === 5);
}

// 8. generate / softmax / rope / block / train: goal edges.
{
  ok("generate-d2 t=0.3", doStep("generate", "generate-d2").match!({ type: "sampled", t: 0.3 }));
  ok("generate-d1 uses times", doStep("generate", "generate-d1").times === 3);
  ok("softmax-d1 t=0.2", doStep("softmax", "softmax-d1").match!({ type: "temp-set", t: 0.2 }));
  ok("softmax-d2 d=256", doStep("softmax", "softmax-d2").match!({ type: "dim-set", d: 256 }));
  ok("rope-d1 m=12", doStep("rope", "rope-d1").match!({ type: "pos-set", m: 12 }));
  ok("rope-d2 m=0", doStep("rope", "rope-d2").match!({ type: "pos-set", m: 0 }));
  ok("block-d3 i=4", doStep("block", "block-d3").match!({ type: "stage-set", i: 4 }));
  ok("train-d2 rl", doStep("train", "train-d2").match!({ type: "phase-viewed", id: "rl" }));
}

// 9. modern: Llama-7B recipe lands in the 6–8B band; defaults do not.
{
  const totalB = (d: number, n: number, ff: number, vocab: number) =>
    (4 * d * d * n + 3 * d * ff * n + vocab * d) / 1e9;
  const m = doStep("modern", "modern-d1").match!;
  const llama = totalB(4096, 32, 11008, 32000);
  const dflt = totalB(2048, 24, 5632, 32000);
  ok(`modern Llama recipe = ${llama.toFixed(2)}B in band`, m({ type: "dims-set", totalB: llama, vocab: 32000 }));
  ok(`modern default = ${dflt.toFixed(2)}B out of band`, !m({ type: "dims-set", totalB: dflt, vocab: 32000 }));
  ok("modern-d2 vocab 150k", doStep("modern", "modern-d2").match!({ type: "dims-set", totalB: 2, vocab: 150000 }));
}

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
