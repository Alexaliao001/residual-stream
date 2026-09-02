/**
 * 原子化纯逻辑测试：引擎、进度、路由、每课事件匹配。
 * 运行：npx tsx scripts/unit-check.mts
 */
import {
  softmax,
  scaledDotProductAttention,
  rope,
  fmt,
  cosine,
  sampleCategorical,
  layerNorm,
  mulberry32,
} from "../src/lib/tensor";
import {
  greedyTokenize,
  embedTokens,
  projectQKV,
  attentionBlock,
  transformerBlock,
  ffn,
  unembed,
  nextTokenProbs,
  TOY_VOCAB,
  EMBED_2D,
  D_MODEL,
  N_HEADS,
} from "../src/lib/tiny";
import { nextStreak, dayKey, identityCopy } from "../src/lib/product";
import { LESSONS } from "../src/data/lessons";
import { CHAPTERS, chapterById, nextChapter, prevChapter } from "../src/data/curriculum";
import { EXAM } from "../src/data/exam";

let failures = 0;
let count = 0;
function ok(name: string, cond: boolean, extra = "") {
  count += 1;
  if (!cond) {
    failures += 1;
    console.log(`FAIL ${name}${extra ? ` — ${extra}` : ""}`);
  }
}
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

// ---------- softmax ----------
{
  const p = softmax([1, 2, 3]);
  ok("softmax sums to 1", near(p.reduce((s, x) => s + x, 0), 1), `sum=${p.reduce((s, x) => s + x, 0)}`);
  ok("softmax monotone", p[0]! < p[1]! && p[1]! < p[2]!);
  const low = softmax([1, 2, 3], 0.2);
  ok("softmax low-T sharper", low[2]! > p[2]!);
  const high = softmax([1, 2, 3], 10);
  ok("softmax high-T flatter", high[2]! < p[2]!);
  const huge = softmax([1000, 1001]);
  ok("softmax overflow-safe", Number.isFinite(huge[0]!) && Number.isFinite(huge[1]!));
}

// ---------- causal attention ----------
{
  const r = scaledDotProductAttention(
    [[1, 0], [0, 1], [1, 1]],
    [[1, 0], [0, 1], [1, 1]],
    [[1, 2], [3, 4], [5, 6]],
    true,
  );
  ok("causal upper triangle = 0", r.weights[0]![1] === 0 && r.weights[0]![2] === 0 && r.weights[1]![2] === 0);
  ok("causal row sums = 1", r.weights.every((row) => near(row.reduce((s, x) => s + x, 0), 1)));
  ok("first row all on self", near(r.weights[0]![0]!, 1));
  ok("weights non-negative", r.weights.every((row) => row.every((x) => x >= 0)));
  const nc = scaledDotProductAttention(
    [[1, 0], [0, 1]],
    [[1, 0], [0, 1]],
    [[1, 2], [3, 4]],
    false,
  );
  ok("no-mask allows future", nc.weights[0]![1]! > 0);
  ok("scores carry -inf on causal", r.scores[0]![1] === Number.NEGATIVE_INFINITY);
}

// ---------- rope ----------
{
  const v = [1, 0, 0.5, 0.5, 0, 0, 0, 0];
  const len0 = Math.hypot(v[0]!, v[1]!);
  const r = rope(v, 7);
  const len1 = Math.hypot(r[0]!, r[1]!);
  ok("rope preserves length", near(len0, len1), `${len0} vs ${len1}`);
  const r0 = rope(v, 0);
  ok("rope m=0 is identity", r0.every((x, i) => near(x, v[i]!)));
  const ra = rope([1, 0, 0, 0, 0, 0, 0, 0], 3);
  const rb = rope([1, 0, 0, 0, 0, 0, 0, 0], 5);
  ok("rope different positions differ", ra[0] !== rb[0] || ra[1] !== rb[1]);
}

// ---------- fmt ----------
{
  ok("fmt minus-sign", fmt(-0.5, 1) === "−0.5", fmt(-0.5, 1));
  ok("fmt -inf", fmt(Number.NEGATIVE_INFINITY) === "−∞");
  ok("fmt small uses exp", fmt(0.001, 2).includes("e"), fmt(0.001, 2));
}

// ---------- layerNorm ----------
{
  const n = layerNorm([1, 2, 3, 4]);
  const mean = n.reduce((s, x) => s + x, 0) / n.length;
  ok("layernorm zero mean", near(mean, 0, 1e-6), `${mean}`);
}

// ---------- sampleCategorical ----------
{
  const rng = mulberry32(42);
  let sum = 0;
  for (let i = 0; i < 2000; i++) sum += sampleCategorical([0, 0, 1], rng);
  ok("categorical always picks mass", sum === 4000);
}

// ---------- tokenizer ----------
{
  const t1 = greedyTokenize("我爱猫");
  ok("tokenize basic", t1.join("") === "我爱猫" && t1.length === 3, JSON.stringify(t1));
  const t2 = greedyTokenize("  我 爱 猫 ");
  ok("tokenize strips spaces", t2.join("") === "我爱猫", JSON.stringify(t2));
  const t3 = greedyTokenize("");
  ok("tokenize empty -> []", t3.length === 0);
  const t4 = greedyTokenize("天气好");
  ok("tokenize greedy longest first", t4.join("") === "天气好", JSON.stringify(t4));
  const t5 = greedyTokenize("zzz未知");
  ok("tokenize unknown chars kept", t5.join("") === "zzz未知", JSON.stringify(t5));
  const t6 = greedyTokenize("我".repeat(30));
  ok("tokenize caps at 10", t6.length === 10, `${t6.length}`);
}

// ---------- tiny model ----------
{
  const toks = greedyTokenize("我爱猫");
  const xs = embedTokens(toks);
  ok("embed shape", xs.length === 3 && xs[0]!.length === D_MODEL);
  const { Q, K, V } = projectQKV(xs);
  ok("qkv shapes", Q.length === 3 && K.length === 3 && V.length === 3);
  const attn = attentionBlock(xs, true);
  ok("heads count", attn.headOuts.length === N_HEADS);
  for (let h = 0; h < N_HEADS; h++) {
    const w = attn.headOuts[h]!.weights;
    ok(`head ${h} row sums = 1`, w.every((row) => near(row.reduce((s, x) => s + x, 0), 1)));
    ok(`head ${h} causal`, w[0]![1] === 0);
  }
  const block = transformerBlock(xs, true);
  ok("block out shape", block.out.length === 3 && block.out[0]!.length === D_MODEL);
  ok("block ff shape (projected back to d)", block.ff.length === 3 && block.ff[0]!.length === D_MODEL);
  const probs = nextTokenProbs(block.out[2]!, 0.8);
  ok("next-token probs length = vocab", probs.length === TOY_VOCAB.length);
  ok("next-token probs sum = 1", near(probs.reduce((s, x) => s + x, 0), 1));
  const logits = unembed(block.out[2]!);
  ok("unembed length = vocab", logits.length === TOY_VOCAB.length);
  const f = ffn([1, 0, 0, 0, 0, 0, 0, 0]);
  ok("ffn shape", f.length === D_MODEL);
  // rotary version must also run
  const attnR = attentionBlock(xs, true, true);
  ok("rotary heads finite", attnR.headOuts[0]!.weights.every((row) => row.every(Number.isFinite)));
}

// ---------- cosine pairs (EmbedLab lesson expectations) ----------
{
  const catDog = cosine(EMBED_2D["猫"]!, EMBED_2D["狗"]!);
  ok("cat-dog high cosine (~0.93)", catDog > 0.9, `${catDog}`);
  // lesson embed-d2 asks for a negative pair: verify at least one exists
  const words = Object.keys(EMBED_2D);
  let neg = false;
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++)
      if (cosine(EMBED_2D[words[i]!]!, EMBED_2D[words[j]!]!) < 0) neg = true;
  ok("a negative cosine pair exists (lesson embed-d2 solvable)", neg);
}

// ---------- curriculum graph ----------
{
  ok("13 chapters", CHAPTERS.length === 13, `${CHAPTERS.length}`);
  ok("indices 1..13", CHAPTERS.every((c, i) => c.index === i + 1));
  ok("ids unique", new Set(CHAPTERS.map((c) => c.id)).size === CHAPTERS.length);
  ok("labs unique", new Set(CHAPTERS.map((c) => c.lab)).size === CHAPTERS.length);
  ok("chapterById roundtrip", CHAPTERS.every((c) => chapterById(c.id) === c));
  ok("nextChapter chain", nextChapter("predict")?.id === "token" && nextChapter("modern") === undefined);
  ok("prevChapter chain", prevChapter("token")?.id === "predict" && prevChapter("predict") === undefined);
}

// ---------- lessons wiring ----------
{
  ok("every chapter has a lesson script", CHAPTERS.every((c) => Array.isArray(LESSONS[c.id]) && LESSONS[c.id]!.length >= 5));
  for (const [cid, steps] of Object.entries(LESSONS)) {
    ok(`lesson ${cid} step ids unique`, new Set(steps.map((s) => s.id)).size === steps.length);
    ok(`lesson ${cid} starts with read`, steps[0]!.kind === "read");
    const quizIds = new Set(chapterById(cid)!.quiz.map((q) => q.id));
    for (const s of steps) {
      if (s.kind === "check" || s.kind === "predict") {
        ok(`lesson ${cid}/${s.id} answer in range`, s.answer >= 0 && s.answer < s.choices.length);
      }
      if (s.kind === "check") {
        const qid = s.id.split("-").slice(1).join("-");
        ok(`lesson ${cid} check ${s.id} references real quiz`, quizIds.has(qid), qid);
      }
    }
  }
  // every do-step's event must be emitted by its lab — verified against a manual map
  const EVENTS: Record<string, string[]> = {
    predict: ["pick", "reset"],
    token: ["merges-set"],
    embed: ["pair-set"],
    loom: ["query-set", "text-set"],
    qkv: ["pair-set"],
    softmax: ["temp-set", "dim-set"],
    mask: ["causal-set"],
    heads: ["head-viewed"],
    rope: ["pos-set"],
    block: ["stage-set"],
    generate: ["sampled", "temp-set", "reset"],
    train: ["phase-viewed"],
    modern: ["dims-set"],
  };
  for (const [cid, steps] of Object.entries(LESSONS)) {
    const lab = chapterById(cid)!.lab;
    for (const s of steps) {
      if (s.kind === "do") {
        ok(
          `lesson ${cid}/${s.id} event "${s.event}" is emitted by lab "${lab}"`,
          (EVENTS[lab] ?? []).includes(s.event),
        );
      }
    }
  }
}

// ---------- lesson event matchers with simulated events ----------
{
  // Each do-step's match predicate is exercised with a synthetic event that a
  // correct user action would produce; a wrong action must NOT satisfy it.
  const cases: [string, string, object, object | null][] = [
    // [chapter, stepId, goodEvent, badEventOrNull]
    ["predict", "predict-d1", { type: "pick", token: "爱", rank: 0, p: 0.5 }, null],
    ["predict", "predict-d2", { type: "pick", token: "吃", rank: 4, p: 0.05 }, { type: "pick", token: "爱", rank: 0, p: 0.5 }],
    ["token", "token-d1", { type: "merges-set", n: 0 }, { type: "merges-set", n: 3 }],
    ["token", "token-d2", { type: "merges-set", n: 8 }, { type: "merges-set", n: 4 }],
    ["embed", "embed-d1", { type: "pair-set", a: "猫", b: "狗", cos: 0.93 }, { type: "pair-set", a: "我", b: "你", cos: 0.9 }],
    ["embed", "embed-d2", { type: "pair-set", a: "猫", b: "黑", cos: -0.4 }, { type: "pair-set", a: "猫", b: "狗", cos: 0.9 }],
    ["loom", "loom-d1", { type: "query-set", index: 2, total: 3 }, { type: "query-set", index: 0, total: 3 }],
    ["loom", "loom-d2", { type: "text-set", joined: "今天天气好" }, { type: "text-set", joined: "我爱猫" }],
    ["qkv", "qkv-d1", { type: "pair-set", qi: 1, kj: 2, score: 1, isMax: false }, { type: "pair-set", qi: 0, kj: 0, score: 0, isMax: false }],
    ["qkv", "qkv-d2", { type: "pair-set", qi: 1, kj: 2, score: 2, isMax: true }, { type: "pair-set", qi: 0, kj: 0, score: 0, isMax: false }],
    ["softmax", "softmax-d1", { type: "temp-set", t: 0.2 }, { type: "temp-set", t: 1 }],
    ["softmax", "softmax-d2", { type: "dim-set", d: 200 }, { type: "dim-set", d: 1 }],
    ["mask", "mask-d1", { type: "causal-set", on: false }, { type: "causal-set", on: true }],
    ["mask", "mask-d2", { type: "causal-set", on: true }, { type: "causal-set", on: false }],
    ["heads", "heads-d1", { type: "head-viewed", h: 1 }, { type: "head-viewed", h: 0 }],
    ["rope", "rope-d1", { type: "pos-set", m: 12 }, { type: "pos-set", m: 1 }],
    ["rope", "rope-d2", { type: "pos-set", m: 0 }, { type: "pos-set", m: 6 }],
    ["block", "block-d1", { type: "stage-set", i: 1 }, { type: "stage-set", i: 0 }],
    ["block", "block-d2", { type: "stage-set", i: 2 }, { type: "stage-set", i: 1 }],
    ["block", "block-d3", { type: "stage-set", i: 4 }, { type: "stage-set", i: 2 }],
    ["generate", "generate-d2", { type: "sampled", token: "爱", p: 0.5, t: 0.3 }, { type: "sampled", token: "爱", p: 0.5, t: 0.8 }],
    ["train", "train-d1", { type: "phase-viewed", id: "sft" }, { type: "phase-viewed", id: "pt" }],
    ["train", "train-d2", { type: "phase-viewed", id: "rl" }, { type: "phase-viewed", id: "sft" }],
    ["modern", "modern-d1", { type: "dims-set", d: 4096, n: 32, h: 32, ff: 11008, vocab: 32000, totalB: 7.0 }, { type: "dims-set", d: 1024, n: 8, h: 8, ff: 2048, vocab: 16000, totalB: 0.1 }],
    ["modern", "modern-d2", { type: "dims-set", d: 4096, n: 32, h: 32, ff: 11008, vocab: 150000, totalB: 7.6 }, { type: "dims-set", d: 4096, n: 32, h: 32, ff: 11008, vocab: 32000, totalB: 7.0 }],
  ];
  for (const [cid, sid, good, bad] of cases) {
    const step = LESSONS[cid]!.find((s) => s.id === sid);
    ok(`matcher case ${cid}/${sid} exists`, step !== undefined);
    if (!step || step.kind !== "do") continue;
    const match = step.match ?? (() => true);
    ok(`matcher ${cid}/${sid} accepts the correct action`, match(good as never));
    if (bad) ok(`matcher ${cid}/${sid} rejects the wrong action`, !match(bad as never));
  }
  // generate-d1 has times=3 and no match: verify any 3 sampled events satisfy
  const g1 = LESSONS["generate"]!.find((s) => s.id === "generate-d1")!;
  ok("generate-d1 needs exactly 3 samples", g1.kind === "do" && g1.times === 3 && !g1.match);
}

// ---------- exam ----------
{
  ok("exam has 10 questions", EXAM.length === 10, `${EXAM.length}`);
  ok("exam answers in range", EXAM.every((q) => q.answer >= 0 && q.answer < q.choices.length));
  ok("exam ids unique", new Set(EXAM.map((q) => q.id)).size === EXAM.length);
}

// ---------- streak ----------
{
  const today = new Date();
  const iso = (d: Date) => d.toISOString();
  ok("streak first open = 1", nextStreak(undefined, 0) === 1);
  ok("streak same day unchanged", nextStreak(iso(today), 5) === 5);
  const y = new Date();
  y.setDate(y.getDate() - 1);
  ok("streak next day increments", nextStreak(iso(y), 5) === 6);
  const gap = new Date();
  gap.setDate(gap.getDate() - 3);
  ok("streak gap resets to 1", nextStreak(iso(gap), 9) === 1);
  ok("dayKey format", /^\d{4}-\d{2}-\d{2}$/.test(dayKey()));
}

// ---------- identity ----------
{
  ok("identityCopy fallback", identityCopy(null).id === "engineer");
  ok("identityCopy each", ["engineer", "student", "switcher"].every((id) => identityCopy(id as never).id === id));
}

// ---------- quiz steps in lessons: correct answer must be pickable ----------
{
  for (const [cid, steps] of Object.entries(LESSONS)) {
    for (const s of steps) {
      if (s.kind === "predict" || s.kind === "check") {
        ok(`quiz ${cid}/${s.id} has >= 3 choices`, s.choices.length >= 3);
        ok(`quiz ${cid}/${s.id} has why`, s.why.zh.length > 0 && s.why.en.length > 0);
      }
    }
  }
}

console.log(`\n${failures === 0 ? "ALL PASS" : `${failures} FAILURES`} — ${count} assertions`);
process.exit(failures === 0 ? 0 : 1);
