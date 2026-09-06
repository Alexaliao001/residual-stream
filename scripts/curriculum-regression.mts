import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CHAPTERS } from "../src/data/curriculum.ts";
import { LESSONS } from "../src/data/lessons.ts";
import { EXAM } from "../src/data/exam.ts";
import { LoomLab } from "../src/labs/LoomLab.tsx";
import { applyMerges } from "../src/labs/TokenLab.tsx";
import { embedTokens, transformerBlock } from "../src/lib/tiny.ts";
import { dot, layerNorm, rope, scaledDotProductAttention, softmax } from "../src/lib/tensor.ts";

function near(actual: number, expected: number, label: string, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} != ${expected}`);
}

// A fresh numerical example: masking blocks future values, not just their appearance.
const Q = [[1, 0], [0, 1], [1, 1]];
const K = [[0.2, 0.4], [0.5, -0.1], [0.3, 0.7]];
const V = [[2], [6], [10]];
const causal = scaledDotProductAttention(Q, K, V, true);
const unmasked = scaledDotProductAttention(Q, K, V, false);
for (let i = 0; i < Q.length; i++) {
  near(causal.weights[i]!.reduce((a, b) => a + b, 0), 1, `row ${i} normalized`);
  for (let j = i + 1; j < Q.length; j++) assert.equal(causal.weights[i]![j], 0);
}
assert.ok(unmasked.weights[0]!.every((weight) => weight > 0));
near(causal.output[0]![0]!, 2, "first causal token only sees itself");
const changedFuture = scaledDotProductAttention(Q, K, [[2], [6], [1000]], true);
near(changedFuture.output[0]![0]!, causal.output[0]![0]!, "future V cannot reach first token");
near(changedFuture.output[1]![0]!, causal.output[1]![0]!, "future V cannot reach second token");
assert.ok(Math.abs(changedFuture.output[2]![0]! - causal.output[2]![0]!) > 1);

// Q/K determine weights; changing a visible Value changes the output alone.
// The tiny attention API is square, so use two identical query rows.
const before = scaledDotProductAttention([[1], [1]], [[Math.log(0.25)], [Math.log(0.75)]], [[2], [6]], false);
const after = scaledDotProductAttention([[1], [1]], [[Math.log(0.25)], [Math.log(0.75)]], [[2], [10]], false);
assert.deepEqual(before.weights, after.weights);
near(before.output[0]![0]!, 5, "original weighted Value");
near(after.output[0]![0]!, 8, "changed weighted Value");

// Every stage belongs to the same Pre-LN forward pass.
const xs = embedTokens(["我", "爱", "猫"]);
const block = transformerBlock(xs, true);
for (let i = 0; i < xs.length; i++) {
  assert.deepEqual(block.n1[i], layerNorm(xs[i]!));
  assert.deepEqual(block.n2[i], layerNorm(block.mid[i]!));
  for (let d = 0; d < xs[i]!.length; d++) {
    near(block.mid[i]![d]!, xs[i]![d]! + block.attn.projected[i]![d]!, "attention residual");
    near(block.out[i]![d]!, block.mid[i]![d]! + block.ff[i]![d]!, "FFN residual");
  }
}
const changedBlock = transformerBlock(embedTokens(["我", "爱", "狗"]), true);
assert.deepEqual(changedBlock.out.slice(0, 2), block.out.slice(0, 2), "future content cannot change earlier block outputs");

// Follow the actual softmax lesson order: larger T is relative flattening, not uniformity.
const scores = [0.4, 1.1, 0.2, 2, -0.3].map((x) => x * Math.sqrt(200));
const cold = softmax(scores, 0.2);
const warmer = softmax(scores, 3);
assert.ok(Math.max(...warmer) < Math.max(...cold));
assert.ok(Math.max(...warmer) > 0.98, "large score gaps remain sharp at finite T");
const entropy = (p: number[]) => -p.reduce((sum, x) => sum + (x ? x * Math.log(x) : 0), 0);
assert.ok(entropy(warmer) > entropy(cold));
const almostUniform = softmax(scores, 1e6);
almostUniform.forEach((p) => near(p, 0.2, "large-temperature limit", 1e-5));

// Standard RoPE preserves norm and, with content/frequencies fixed, common position shifts.
const q = [0.2, 0.7, -0.3, 0.4];
const k = [-0.6, 0.1, 0.8, 0.2];
near(dot(rope(q, 12), rope(q, 12)), dot(q, q), "rotation preserves norm");
near(dot(rope(q, 1), rope(k, 3)), dot(rope(q, 6), rope(k, 8)), "shared shift preserves dot product");
assert.ok(Math.abs(dot(rope(q, 1), rope(k, 3)) - dot(rope(q.map(x => 2 * x), 1), rope(k, 3))) > 1e-3, "content still affects the RoPE dot product");

// Applying hand-written rules is order-sensitive; it is not fitting a tokenizer.
const chars = [..."lowest·不开心"];
assert.deepEqual(applyMerges(chars, 0), chars);
assert.deepEqual(applyMerges(chars, 8), ["lowest", "·", "不开", "心"]);
for (let n = 1; n <= 8; n++) assert.ok(applyMerges(chars, n).length <= applyMerges(chars, n - 1).length);
assert.deepEqual(applyMerges([..."lowest··不开心"], 8), ["lowest", "·", "·", "不开", "心"]);

// Render the real component: masked future entries must not produce visible threads.
const loomHtml = renderToStaticMarkup(createElement(LoomLab));
assert.equal((loomHtml.match(/<path\b[^>]*class="loom-thread/g) ?? []).length, 1);
// The first row's sole path is vertical (zero-width bbox): its glow needs a real canvas region.
const glow = loomHtml.match(/<filter\b[^>]*id="loom-glow"[^>]*>/)?.[0] ?? "";
assert.match(glow, /filterUnits="userSpaceOnUse"/);
const attribute = (name: string) => Number(glow.match(new RegExp(`${name}="([^\"]+)"`))?.[1]);
const fx = attribute("x"), fy = attribute("y"), fw = attribute("width"), fh = attribute("height");
const selfPath = loomHtml.match(/<path\b[^>]*class="loom-thread[^>]*>/)?.[0] ?? "";
const selfX = Number(selfPath.match(/d="M ([0-9.]+) 44/)?.[1]);
assert.ok(fx < selfX && fx + fw > selfX && fy < 44 && fy + fh > 148,
  "glow region must contain the zero-width self path from y=44 to y=148");

assert.ok(loomHtml.includes("因果掩码开"));
const maskTasks = LESSONS.loom!.filter((step) => step.kind === "do" && step.event === "causal-set");
assert.equal(maskTasks.length, 2);
assert.ok(maskTasks[0]!.kind === "do" && maskTasks[0]!.match?.({ type: "causal-set", on: false }));
assert.ok(maskTasks[1]!.kind === "do" && maskTasks[1]!.match?.({ type: "causal-set", on: true }));

// Keep every answer well-formed, and prevent a fixed-option strategy earning a high grade.
assert.equal(EXAM.length, 10);
const fixedOptionScores = [0, 1, 2, 3].map((index) => EXAM.filter((q) => q.answer === index).length);
assert.ok(Math.max(...fixedOptionScores) <= 3, `biased exam answers: ${fixedOptionScores}`);
for (const q of [...CHAPTERS.flatMap((c) => c.quiz), ...EXAM]) {
  assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length, q.id);
  assert.ok(q.choices.every((c) => c.zh.trim() && c.en.trim()), q.id);
}
for (const [chapter, steps] of Object.entries(LESSONS)) {
  assert.equal(new Set(steps.map((s) => s.id)).size, steps.length, `${chapter}: duplicate step ids`);
}
console.log("PASS: attention/mask, Value intervention, Pre-LN residuals, softmax, RoPE, BPE, Loom SSR/tasks, exam integrity");
