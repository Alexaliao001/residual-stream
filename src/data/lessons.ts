import { b } from "../lib/bi";
import type { LessonStep, QuizStep } from "../lib/lesson";
import { CHAPTERS } from "./curriculum";

/** Reuse a chapter's quiz question as a gating check step. */
function q(cid: string, qid: string): QuizStep {
  const ch = CHAPTERS.find((c) => c.id === cid)!;
  const question = ch.quiz.find((x) => x.id === qid)!;
  return {
    kind: "check",
    id: `${cid}-${qid}`,
    body: question.prompt,
    choices: question.choices,
    answer: question.answer,
    why: question.why,
  };
}

export const LESSONS: Record<string, LessonStep[]> = {
  predict: [
    {
      kind: "read",
      id: "predict-intro",
      body: b(
        "右边是一台最小的预言机：给定已写出的词，它只输出一件事——下一个词的概率分布。柱子越高，越可能被选中。",
        "On the bench is a minimal predictor: given the words written so far, it outputs one thing — the probability of each next word. Taller bar, likelier pick.",
      ),
    },
    {
      kind: "do",
      id: "predict-d1",
      body: b("在实验台点任意一个候选词，把句子接长一步。", "Tap any candidate word on the bench to grow the sentence by one."),
      event: "pick",
      done: b(
        "注意：你一点，柱子立刻重排——前缀变了，条件变了，分布就得重算。",
        "Notice: the moment you tap, the bars reshuffle — prefix changed, condition changed, distribution recomputed.",
      ),
    },
    {
      kind: "predict",
      id: "predict-guess",
      body: b("接着往下接，每一步的分布会一样吗？", "Keep going. Is the distribution the same at every step?"),
      choices: [
        b("一样，分布是训练时固定死的", "Same — the distribution is frozen at training"),
        b("不一样，前缀每长一格分布就变", "Different — it changes as the prefix grows"),
        b("只有遇到句号才会变", "Only changes at a period"),
      ],
      answer: 1,
      why: b(
        "它算的是 P(下一个 | 前缀)。条件变，分布变。「聊天」就是这一步重复几百次。",
        "It computes P(next | prefix). Condition changes, distribution changes. “Chat” is this step repeated hundreds of times.",
      ),
    },
    {
      kind: "do",
      id: "predict-d2",
      body: b("故意点一个矮柱子（排名靠后的低概率词），看句子被带去哪。", "Deliberately tap a short bar (a low-probability word) and see where the sentence goes."),
      event: "pick",
      match: (e) => (e.rank as number) >= 4,
      hint: b("柱子矮 = 概率低，但不是零。", "Short bar = low probability, not zero."),
      done: b(
        "低概率不等于不可能。采样一旦走了小路，后面的分布就顺着小路继续——这就是「一步跑偏、越编越远」的机制。",
        "Low probability ≠ impossible. Once sampling takes the side path, later distributions follow it — the mechanism behind drifting further off track.",
      ),
    },
    q("predict", "p1"),
    q("predict", "p2"),
  ],

  token: [
    {
      kind: "read",
      id: "token-intro",
      body: b(
        "模型接收的是词表编号。这个字符级玩具按一份手工规则逐步合并；真实 BPE 先从训练语料学习规则，再用学好的规则切分新输入。",
        "The model receives vocabulary ids. This character-level toy applies hand-written merges. Real BPE first learns rules from a corpus, then applies them to new inputs.",
      ),
    },
    {
      kind: "do",
      id: "token-d1",
      body: b("把「合并步数」拉到 0，看文本退回纯字符。", "Drag “merge steps” to 0 and watch the text fall back to raw characters."),
      event: "merges-set",
      match: (e) => (e.n as number) === 0,
      done: b(
        "这就是起点：任何文本都能表示，但序列很长，模型读得慢。",
        "This is the starting point: any text is representable, but sequences are long and reading is slow.",
      ),
    },
    {
      kind: "do",
      id: "token-d2",
      body: b("再拉到最大 8 步，数一数 token 变成了几块。", "Drag to the max of 8 steps and count how many pieces remain."),
      event: "merges-set",
      match: (e) => (e.n as number) === 8,
      done: b(
        "规则已全部应用。默认文本会变成 lowest / · / 不开 / 心：先合并「不开」后，后面的「开+心」规则就不再匹配。合并顺序很重要。",
        "All rules are applied. The default text becomes lowest / · / 不开 / 心: after 不开 merges, the later 开+心 rule no longer matches. Merge order matters.",
      ),
    },
    {
      kind: "predict",
      id: "token-guess",
      body: b("合并步数越多，同一段文本的 token 数通常会？", "More merge steps — the token count for the same text usually?"),
      choices: [b("越少", "Decreases"), b("越多", "Increases"), b("不变", "Stays the same")],
      answer: 0,
      why: b(
        "合并只会把相邻的两块粘成一块——序列只会变短或不变。这正是「压缩」二字的含义。",
        "Merging only glues two adjacent pieces into one — the sequence can only shrink or stay. That is literally what compression means.",
      ),
    },
    q("token", "t1"),
    q("token", "t2"),
  ],

  embed: [
    {
      kind: "read",
      id: "embed-intro",
      body: b(
        "Embedding 是查表：token id → d 维向量。实验台是一张手工二维地图；真模型是几千维，但「距离 = 用法相近」的几何直觉相同。",
        "Embedding is a lookup: token id → d-dimensional vector. The bench is a hand-made 2D map; real models are thousands of dimensions, but “distance ≈ similar usage” holds either way.",
      ),
    },
    {
      kind: "do",
      id: "embed-d1",
      body: b("选中「猫」和「狗」这一对，读出余弦相似度。", "Select the pair 「猫」(cat) and 「狗」(dog) and read the cosine similarity."),
      event: "pair-set",
      match: (e) => {
        const pair = [e.a, e.b];
        return pair.includes("猫") && pair.includes("狗");
      },
      done: b(
        "cos ≈ 0.93：这张手工地图把猫和狗放得很近，用来演示方向相近。真实 embedding 的位置由训练学得，未必是这个数值。",
        "cos ≈ 0.93: this hand-made map places cat and dog in similar directions. Real embeddings are learned; their cosine need not equal this value.",
      ),
    },
    {
      kind: "do",
      id: "embed-d2",
      body: b("再找出一对余弦为负的词（方向相反）。", "Now find a pair with negative cosine (opposite directions)."),
      event: "pair-set",
      match: (e) => (e.cos as number) < 0,
      hint: b("试试语义不相干的两类，比如动物 vs 颜色。", "Try two unrelated categories, e.g. animals vs colors."),
      done: b(
        "负余弦只表示这两个向量方向相反，不等于反义词。本图的坐标是手工指定的。",
        "Negative cosine means opposing vector directions, not antonyms. Coordinates in this map are hand-written.",
      ),
    },
    {
      kind: "predict",
      id: "embed-guess",
      body: b("「猫」和「狗」靠近的根本原因是？", "The root cause of 「猫」 and 「狗」 being close?"),
      choices: [
        b("字形相似", "Their glyphs look alike"),
        b("训练数据里的用法和上下文相近", "Similar usage and context in the training data"),
        b("词典把它们标成了同类", "A dictionary labeled them the same class"),
      ],
      answer: 1,
      why: b(
        "真实 embedding 通过训练目标更新，用法相近的 token 往往有相近表示；这里的手工地图只展示这种几何直觉。",
        "Real embeddings are updated by a training objective; tokens with similar usage often have similar representations. This hand-made map illustrates that intuition.",
      ),
    },
    q("embed", "e1"),
    q("embed", "e2"),
  ],

  loom: [
    {
      kind: "read",
      id: "loom-intro",
      body: b(
        "先看一句「我爱猫」。上排是正在取信息的词，下排是信息来源。线越粗，取用比例越高；没有线就代表权重为 0。现在亲手检查：第一个词能不能看未来。",
        "Start with “我爱猫” (“I love cat”). Top tokens request information; bottom tokens supply it. Thicker lines mean larger shares; no line means zero weight. Test whether the first token can see the future.",
      ),
    },
    {
      kind: "predict",
      id: "loom-guess",
      body: b("默认的因果掩码开着时，第一个词能从哪里取信息？", "With the causal mask on, where can the first token take information from?"),
      choices: [
        b("所有词，包括右边的未来", "Every token, including the future on its right"),
        b("只有自己", "Only itself"),
        b("只能看最后一个词", "Only the final token"),
      ],
      answer: 1,
      why: b(
        "因果掩码把未来位置的权重设为 0。第一个位置没有过去，只剩自己，权重就是 1。",
        "The causal mask gives future positions zero weight. The first position has no past, so only itself remains, with weight 1.",
      ),
    },
    {
      kind: "do",
      id: "loom-unmask",
      body: b("点「关掉：允许看未来」，观察第一行多出的连线和非零权重。", "Tap “Off: allow future tokens” and inspect the new lines and nonzero weights in the first row."),
      event: "causal-set",
      match: (e) => e.on === false,
      done: b(
        "现在未来也能向第一个位置传信息。若用完整答案做下一词训练，这会泄漏本该预测的内容。",
        "Future tokens can now send information to the first position. In next-token training on a full answer, that leaks the content the model is supposed to predict.",
      ),
    },
    {
      kind: "do",
      id: "loom-remask",
      body: b("再点「因果掩码开」，看未来连线消失，第一行只剩自己的权重为 1。", "Turn the causal mask on again: future lines disappear and the first row assigns weight 1 only to itself."),
      event: "causal-set",
      match: (e) => e.on === true,
      done: b(
        "规则是「能看自己和过去，不能看未来」。你可以改句子、选别的行继续检查；权重来自演示参数，不代表真实语义。",
        "The rule is: itself and the past are visible; the future is not. Try another sentence or row. The weights come from demonstration parameters, not learned semantics.",
      ),
    },
    {
      kind: "check",
      id: "loom-transfer",
      body: b("换成四个 token「你 / 很 / 爱 / 狗」。因果掩码开着，第二个 token「很」能看哪些位置？", "A new four-token sequence: “你 / 很 / 爱 / 狗”. With the causal mask on, which positions can the second token see?"),
      choices: [
        b("四个都能看", "All four"),
        b("只有「你」", "Only the first token"),
        b("「你」和「很」", "The first and second tokens"),
        b("「爱」和「狗」", "The third and fourth tokens"),
      ],
      answer: 2,
      why: b("第二行允许第 1、2 列，后两列权重为 0。换了句子，因果规则仍相同。", "Row 2 permits columns 1 and 2; later columns have zero weight. The causal rule stays the same for a new sentence."),
    },
    q("loom", "l1"),
  ],

  qkv: [
    {
      kind: "read",
      id: "qkv-intro",
      body: b(
        "同一个向量 x 乘三张矩阵，分裂成三个角色：Q = 我在找什么，K = 我的标签，V = 我真正交出的内容。匹配用 Q·K，搬运用 V。",
        "One vector x, three matrices, three roles: Q = what I’m searching for, K = my label, V = what I actually hand over. Matching uses Q·K; transport uses V.",
      ),
    },
    {
      kind: "do",
      id: "qkv-d1",
      body: b("把 Q 设为「爱」、K 设为「猫」，读出匹配分数。", "Set Q to 「爱」 (love) and K to 「猫」 (cat), then read the match score."),
      event: "pair-set",
      match: (e) => e.qi === 1 && e.kj === 2,
      done: b(
        "这里算的是尚未加掩码、尚未缩放的原始匹配分数。在因果 decoder 里，「猫」位于「爱」的未来，最终会被掩码禁止。",
        "This is a raw match score, before scaling or masking. In a causal decoder, 猫 is in 爱’s future, so the mask will block this connection.",
      ),
    },
    {
      kind: "do",
      id: "qkv-d2",
      body: b("把 9 种组合试一遍，找出分数最高的一对。", "Try all 9 combinations and find the highest-scoring pair."),
      event: "pair-set",
      match: (e) => e.isMax === true,
      hint: b("3 个 Q × 3 个 K，逐个点。", "3 Qs × 3 Ks — tap through them."),
      done: b(
        "找到了。这组未训练参数只演示点积如何比较，不能据此判断词语语义。匹配用 Q/K，被加权的内容来自 V。",
        "Found it. These untrained parameters demonstrate dot-product comparisons, not word meanings. Q/K determines matching; V supplies the weighted content.",
      ),
    },
    {
      kind: "predict",
      id: "qkv-guess",
      body: b("「猫」这个位置总共拥有几种角色？", "How many roles does the 「猫」 position hold in total?"),
      choices: [
        b("只有 K，因为它是被看的", "Only K, since it is being looked at"),
        b("Q、K、V 三种同时都有", "All three — Q, K, and V at once"),
        b("当宾语时只有 V", "Only V when it is the object"),
      ],
      answer: 1,
      why: b(
        "每个位置都被投影成三份。谁在看、被谁看、交出什么，只取决于用哪一份。",
        "Every position is projected into all three. Who looks, who is seen, what is handed over — it only depends on which copy is used.",
      ),
    },
    q("qkv", "q1"),
    q("qkv", "q2"),
  ],

  softmax: [
    {
      kind: "read",
      id: "softmax-intro",
      body: b(
        "Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V。公式只有一行，陷阱在于 softmax 对尺度极其敏感——现在亲手把它推到失控。",
        "Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V. One line of math. The trap is that softmax is extremely scale-sensitive — push it past the edge yourself.",
      ),
    },
    {
      kind: "do",
      id: "softmax-d1",
      body: b("把 T 拉到最低 0.2，看分布变成一根针。", "Drag T down to 0.2 and watch the distribution become a needle."),
      event: "temp-set",
      match: (e) => (e.t as number) <= 0.25,
      done: b(
        "降低温度放大了分数差距，概率更集中。注意力中的 softmax 过度饱和时，其局部梯度会变小。",
        "Lower temperature amplifies score gaps and concentrates probability. Saturated attention softmax can have very small local gradients.",
      ),
    },
    {
      kind: "do",
      id: "softmax-d2",
      body: b("把模拟 dₖ 拉到 200 以上——相当于一个大模型忘了除 √dₖ。", "Push simulated dₖ above 200 — as if a big model forgot to divide by √dₖ."),
      event: "dim-set",
      match: (e) => (e.d as number) >= 200,
      done: b(
        "维度越大点积越大，效果等同把温度调到极低。这就是原论文必须除 √dₖ 的原因。",
        "Bigger dimension, bigger dot products — equivalent to an extremely low temperature. That is why the original paper divides by √dₖ.",
      ),
    },
    {
      kind: "predict",
      id: "softmax-guess",
      body: b("保持刚才的大 dₖ，把 T 从 0.2 调高到 3.0，分布相对刚才会怎样？", "Keep the large dₖ and raise T from 0.2 to 3.0. How does the distribution change relative to before?"),
      choices: [b("更尖锐", "Sharper"), b("相对更平，但可能仍很尖锐", "Flatter than before, but possibly still sharp"), b("保持不变", "Unchanged")],
      answer: 1,
      why: b(
        "提高温度会相对抹平差距，但 dₖ=200、T=3 时最大项仍约 98.5%。接近均匀还需要温度相对于分数差距足够大；温度不是真实性的保证。",
        "Raising temperature reduces gaps relatively, but at dₖ=200 and T=3 the largest probability is still about 98.5%. Near-uniformity requires temperature large enough relative to score gaps; temperature does not guarantee truth.",
      ),
    },
    q("softmax", "s1"),
    q("softmax", "s2"),
  ],

  mask: [
    {
      kind: "read",
      id: "mask-intro",
      body: b(
        "自回归的铁律：写第 t 个词时，未来必须不存在。实现只有一招——把分数矩阵的某半边打成 −∞，softmax 后权重为 0。",
        "The autoregressive iron rule: when writing token t, the future must not exist. One trick does it — set half the score matrix to −∞ so its softmax weight is 0.",
      ),
    },
    {
      kind: "predict",
      id: "mask-guess",
      body: b("掩码打开时，权重矩阵哪个区域恒为 0？", "With the mask on, which region of the weight matrix is always 0?"),
      choices: [
        b("上三角（未来）", "Upper triangle (the future)"),
        b("下三角（历史）", "Lower triangle (the past)"),
        b("对角线（自己）", "The diagonal (itself)"),
      ],
      answer: 0,
      why: b(
        "行 = 谁在看，列 = 被看。j > i 的格子就是「偷看未来」，全部封死；对角线永远保留——自己总能看见自己。",
        "Rows = watchers, columns = watched. Cells with j > i are “peeking at the future” and are sealed; the diagonal always survives — you can always see yourself.",
      ),
    },
    {
      kind: "do",
      id: "mask-d1",
      body: b("点「关掉（作弊）」，看上三角亮起来。", "Tap “Off (cheat)” and watch the upper triangle light up."),
      event: "causal-set",
      match: (e) => e.on === false,
      done: b(
        "现在每个字都能看见右边的答案。训练时这样做，loss 会漂亮得毫无意义——它在抄，不在学。",
        "Now every token sees the answers on its right. Training this way gives a beautifully meaningless loss — it is copying, not learning.",
      ),
    },
    {
      kind: "do",
      id: "mask-d2",
      body: b("把掩码重新打开，恢复闭卷。", "Turn the mask back on. Closed-book again."),
      event: "causal-set",
      match: (e) => e.on === true,
      done: b(
        "训练与推理戴同一张面具，训练学到的习惯推理时才用得上。",
        "Training and inference wear the same mask, so habits learned in training apply at inference.",
      ),
    },
    q("mask", "m1"),
    q("mask", "m2"),
  ],

  heads: [
    {
      kind: "read",
      id: "heads-intro",
      body: b(
        "一种对视方式不够用。把 d_model 切成 h 份，每头独立算一套 QKV 和权重表，最后在特征维拼接、乘 W_O 写回残差流。",
        "One way of looking is not enough. Slice d_model into h heads; each computes its own QKV and weight table, then concatenate along features and write back with W_O.",
      ),
    },
    {
      kind: "do",
      id: "heads-d1",
      body: b("切到「头 1」，对比同一句话的另一张注意力图。", "Switch to “head 1” and compare the other attention pattern for the same sentence."),
      event: "head-viewed",
      match: (e) => (e.h as number) === 1,
      done: b(
        "同样的输入、不同的投影 → 不同的借法。真模型里有的头管指代，有的头管语法，有的头几乎躺平。",
        "Same input, different projections → different borrowing. In real models some heads track coreference, some syntax, some barely work at all.",
      ),
    },
    {
      kind: "predict",
      id: "heads-guess",
      body: b("两个头看到的注意力图为什么不同？", "Why do the two heads see different attention maps?"),
      choices: [
        b("纯随机噪声，没有意义", "Pure random noise, meaningless"),
        b("每头用的是各自那份投影参数", "Each head uses its own projection parameters"),
        b("头 1 被禁止看前文", "Head 1 is forbidden from seeing context"),
      ],
      answer: 1,
      why: b(
        "每头分到 W_Q/W_K/W_V 的不同切片，等于戴上不同的眼镜看同一句话。训练会让各头自发分工。",
        "Each head gets a different slice of W_Q/W_K/W_V — different glasses on the same sentence. Training makes heads specialize on their own.",
      ),
    },
    q("heads", "h1"),
    q("heads", "h2"),
  ],

  rope: [
    {
      kind: "read",
      id: "rope-intro",
      body: b(
        "RoPE 用旋转把位置信息加入 Q/K 的匹配。这里用固定内容向量展示一对维度的旋转；因果掩码本身也提供顺序结构，不能把所有无 RoPE 模型都叫词袋。",
        "RoPE adds position to Q/K matching through rotation. This demo rotates one pair of dimensions with content fixed. A causal mask also provides order structure, so not every model without RoPE is a bag of words.",
      ),
    },
    {
      kind: "do",
      id: "rope-d1",
      body: b("把位置 m 拉到 12，看同一根向量被转到哪。", "Drag position m to 12 and watch the same vector rotate."),
      event: "pos-set",
      match: (e) => (e.m as number) === 12,
      done: b(
        "原始内容向量固定，旋转保持向量长度。方向随位置变化；角度也会周期回绕。",
        "The original content vector is fixed, and rotation preserves its norm. Direction changes with position, with angles wrapping periodically.",
      ),
    },
    {
      kind: "do",
      id: "rope-d2",
      body: b("拉回 m = 0，让两个表盘完全重合。", "Pull back to m = 0 until the two clock faces overlap."),
      event: "pos-set",
      match: (e) => (e.m as number) === 0,
      done: b(
        "位置 0 = 不转。对于固定的 Q/K 内容，位置 i 和 j 的旋转差由 i−j 决定；点积还依赖原始内容向量。",
        "Position 0 means no rotation. For fixed Q/K content, the rotation difference depends on i−j; the dot product also depends on the original content vectors.",
      ),
    },
    {
      kind: "predict",
      id: "rope-guess",
      body: b("固定 Q/K 内容向量时，RoPE 点积中的位置因素依赖什么？", "With Q/K content vectors fixed, what does the positional factor in a RoPE dot product depend on?"),
      choices: [
        b("绝对位置编号", "Absolute position numbers"),
        b("相对距离 i − j", "Relative distance i − j"),
        b("词表 id 的大小", "Vocabulary id values"),
      ],
      answer: 1,
      why: b(
        "Q 转 i·θ，K 转 j·θ，位置因素合成相对旋转 (i−j)·θ。长上下文表现还取决于训练和位置扩展方案，不能仅靠 RoPE 保证。",
        "Q rotates by i·θ and K by j·θ, giving a relative positional rotation (i−j)·θ. Long-context performance also depends on training and extension methods; RoPE alone does not guarantee it.",
      ),
    },
    q("rope", "r1"),
    q("rope", "r2"),
  ],

  block: [
    {
      kind: "read",
      id: "block-intro",
      body: b(
        "一层 = 两次「读出 → 加工 → 写回」：x ← x + Attn(Norm(x))，再 x ← x + FFN(Norm(x))。实验台追踪「猫」的 8 维残差流。",
        "One layer = two “read → transform → write back” passes: x ← x + Attn(Norm(x)), then x ← x + FFN(Norm(x)). The bench tracks 「猫」’s 8-dim residual stream.",
      ),
    },
    {
      kind: "do",
      id: "block-d1",
      body: b("点第 2 步 Attn(Norm x)，看注意力想写入的增量 Δ。", "Tap step 2, Attn(Norm x), to see the increment Δ attention wants to write."),
      event: "stage-set",
      match: (e) => (e.i as number) === 1,
      done: b("这只是支路的产出，还没有进主线。", "This is only the side branch’s output — it has not entered the main line yet."),
    },
    {
      kind: "do",
      id: "block-d2",
      body: b("点第 3 步「残差 x+Δₐ」，看主线被加上增量后的样子。", "Tap step 3, “residual x+Δₐ”, to see the stream after the addition."),
      event: "stage-set",
      match: (e) => (e.i as number) === 2,
      done: b(
        "是「加上去」不是「换掉」——原始信息还在车上，这就是残差连接。",
        "It is “add”, not “replace” — the original information is still aboard. That is the residual connection.",
      ),
    },
    {
      kind: "do",
      id: "block-d3",
      body: b("点到第 5 步，走完 FFN 的第二次读写。", "Jump to step 5 and complete the FFN’s second read-write."),
      event: "stage-set",
      match: (e) => (e.i as number) === 4,
      done: b("这就是完整的一层。真模型只是把它原样重复 N 次。", "That is a complete layer. Real models just repeat it N times, as is."),
    },
    {
      kind: "predict",
      id: "block-guess",
      body: b("如果拆掉残差连接，几十层之后最先坏掉的是？", "Remove the residual connections — after dozens of layers, what breaks first?"),
      choices: [
        b("信息与梯度的通路", "The path for information and gradients"),
        b("softmax 的归一性", "Softmax’s normalization"),
        b("词表大小", "The vocabulary size"),
      ],
      answer: 0,
      why: b(
        "没有这条高速公路，每层都必须完美转述前一层的一切。深度增加时，信号和梯度更难传递，训练通常更困难。",
        "Without the highway, every layer must perfectly restate everything from before. As depth increases, signals and gradients become harder to propagate and training often becomes more difficult.",
      ),
    },
    q("block", "b1"),
    q("block", "b2"),
  ],

  generate: [
    {
      kind: "read",
      id: "generate-intro",
      body: b(
        "生成 = 循环：前向 → 取最后位置的分布 → 采样 → 接回去。实验台是那个 8 维 Transformer 真的在跑，但权重从未训练。",
        "Generation = a loop: forward → take the last position’s distribution → sample → append. This bench is that 8-dim Transformer actually running — with never-trained weights.",
      ),
    },
    {
      kind: "do",
      id: "generate-d1",
      body: b("连点 3 次「生成下一个」。", "Tap “generate next” three times."),
      event: "sampled",
      times: 3,
      done: b(
        "每次点击都是一趟完整前向 + 采样。输出像噪声——架构能跑，智力在权重里，这正是本课要你亲眼看到的。",
        "Every tap is one full forward pass + sample. The output is noise — the architecture runs, intelligence lives in the weights. That is exactly what this lesson shows you.",
      ),
    },
    {
      kind: "do",
      id: "generate-d2",
      body: b("把 T 降到 0.3 以下，再采样一次。", "Drop T below 0.3 and sample once more."),
      event: "sampled",
      match: (e) => (e.t as number) <= 0.3,
      done: b(
        "低温让概率更集中，但这里仍在随机采样；严格贪心是直接取最大项。T 只作用在最后的词表分布上，不改注意力。",
        "Low temperature concentrates probability, but this is still random sampling. Strict greedy decoding takes the largest item directly. T affects only the final vocabulary distribution, not attention.",
      ),
    },
    {
      kind: "predict",
      id: "generate-guess",
      body: b("对话越聊越长时，显存主要被什么吃掉？", "As the chat grows, what eats the memory?"),
      choices: [
        b("逐层缓存的 Key/Value", "The per-layer cached Keys/Values"),
        b("词表矩阵", "The vocabulary matrix"),
        b("梯度", "Gradients"),
      ],
      answer: 0,
      why: b(
        "KV cache 字节数 ≈ batch × 层数 × KV 头数 × 序列长 × d_head × 2 × 每元素字节数。它随历史线性增长；GQA 减少的是 KV 头数。",
        "KV cache bytes ≈ batch × layers × KV heads × sequence × d_head × 2 × bytes per element. It grows linearly with history; GQA reduces the KV-head count.",
      ),
    },
    q("generate", "g1"),
    q("generate", "g2"),
  ],

  train: [
    {
      kind: "read",
      id: "train-intro",
      body: b(
        "同一套 Transformer 可以经过预训练、SFT 和偏好/结果奖励训练。这里是阶段说明卡，没有真正更新权重；比较它们的数据和目标。",
        "One Transformer can undergo pretraining, SFT, and preference or outcome-reward training. These are explanatory cards, not live weight updates; compare their data and objectives.",
      ),
    },
    {
      kind: "do",
      id: "train-d1",
      body: b("点开「SFT」阶段。", "Open the “SFT” stage."),
      event: "phase-viewed",
      match: (e) => e.id === "sft",
      done: b(
        "损失公式没换，还是 next-token；换的是数据分布——从任意网页续写变成「指令后面接合格回答」。",
        "The loss formula is unchanged — still next-token. What changed is the data: from arbitrary web continuation to “instruction followed by a good answer”.",
      ),
    },
    {
      kind: "do",
      id: "train-d2",
      body: b("再点开「偏好 / 奖励」阶段。", "Now open the “Preference / reward” stage."),
      event: "phase-viewed",
      match: (e) => e.id === "rl",
      done: b(
        "目标可以变成偏好或结果奖励。它能调整表达与行为，也可通过可验证奖励改善数学、代码等求解能力。",
        "The objective can become preference or outcome reward. This can shape expression and behavior, and verifiable rewards can improve mathematical or coding problem-solving.",
      ),
    },
    {
      kind: "predict",
      id: "train-guess",
      body: b("训练时为什么能对整句的每个位置并行算 loss？", "Why can training compute the loss for every position in parallel?"),
      choices: [
        b("正确答案已在输入里，因果掩码防止偷看", "The right answers are already in the input; the causal mask prevents peeking"),
        b("GPU 会自动并行任何东西", "GPUs parallelize anything automatically"),
        b("因为 batch 足够大", "Because the batch is big enough"),
      ],
      answer: 0,
      why: b(
        "Teacher forcing：把右移一格的答案喂进去，掩码保证第 i 位看不见第 i 个答案。推理时没有答案可喂，只能逐词采样。",
        "Teacher forcing: feed in answers shifted right by one; the mask guarantees position i never sees answer i. At inference there is nothing to feed, so sampling is one token at a time.",
      ),
    },
    q("train", "tr1"),
    q("train", "tr2"),
  ],

  modern: [
    {
      kind: "read",
      id: "modern-intro",
      body: b(
        "2017 原版到 Llama 系：积木没变，默认零件全换了（Pre-RMSNorm / RoPE / SwiGLU / GQA）。实验台的计算器用现代公式粗算参数量。",
        "From the 2017 original to the Llama line: same blocks, all-new default parts (Pre-RMSNorm / RoPE / SwiGLU / GQA). The bench calculator estimates parameters with modern formulas.",
      ),
    },
    {
      kind: "do",
      id: "modern-d1",
      body: b("调动滑杆，拼出一个约 7B 的模型（合计落在 6–8B 之间）。", "Move the sliders to assemble a ~7B model (total between 6–8B)."),
      event: "dims-set",
      match: (e) => (e.totalB as number) >= 6 && (e.totalB as number) <= 8,
      hint: b(
        "试试 Llama-7B 的配方：d=4096、32 层、d_ff=11008、词表 32k。",
        "Try the Llama-7B recipe: d=4096, 32 layers, d_ff=11008, 32k vocab.",
      ),
      done: b(
        "这就是 Llama-7B 的量级。看清楚了吗——FFN 占了大头，不是注意力。",
        "That is Llama-7B’s scale. See clearly: the FFN is the heavyweight, not attention.",
      ),
    },
    {
      kind: "do",
      id: "modern-d2",
      body: b("只把词表拉到 150k，看 embedding 那一项的变化。", "Push only the vocabulary to 150k and watch the embedding term change."),
      event: "dims-set",
      match: (e) => (e.vocab as number) >= 150000,
      done: b(
        "词表项随 |V| × d 增长。比如 150k × 4096 约为 0.61B；达到多大取决于宽度。若输出头未绑定，还要额外计入另一份矩阵。",
        "The vocabulary term scales as |V| × d. For example, 150k × 4096 is about 0.61B; its size depends on width. An untied output head adds another matrix.",
      ),
    },
    {
      kind: "predict",
      id: "modern-guess",
      body: b("现代 LLM 的参数大头通常在哪？", "Where do most parameters in a modern LLM usually sit?"),
      choices: [
        b("FFN（SwiGLU 的三块矩阵）", "The FFN (SwiGLU’s three matrices)"),
        b("注意力的 QKVO", "Attention’s QKVO"),
        b("LayerNorm", "LayerNorm"),
      ],
      answer: 0,
      why: b(
        "3·d·d_ff·N 通常超过 4·d²·N。读模型卡时先看 FFN，再看注意力。",
        "3·d·d_ff·N usually exceeds 4·d²·N. Reading a model card: check the FFN first, attention second.",
      ),
    },
    q("modern", "mo1"),
    q("modern", "mo2"),
  ],
};
