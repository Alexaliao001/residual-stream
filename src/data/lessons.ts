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
        "模型看不见汉字或字母，只看见词表编号。实验台上的 BPE 玩具从纯字符出发，每一步合并语料里最常见的相邻对。",
        "The model sees no characters or letters — only vocabulary ids. This BPE toy starts from raw characters and merges the most common adjacent pair each step.",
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
        "常见组合（est、low、开心）结成整块；生僻组合仍是零件。词表就是这么长出来的。",
        "Common combos (est, low, 开心) fuse into chunks; rare ones stay as parts. This is how a vocabulary grows.",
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
        "cos ≈ 0.93：训练数据里它们出现的位置几乎可以互换，所以被推到了一起。",
        "cos ≈ 0.93: in the training data they appear in nearly interchangeable positions, so they were pushed together.",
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
        "负相关不是「反义词」，只是训练把它们推向了不同方向——几何来自统计，不来自词典。",
        "Negative correlation is not “antonym” — training simply pushed them apart. Geometry from statistics, not dictionaries.",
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
        "没有人写规则。共现统计把可互换的词推近——这是整个 embedding 层唯一的「知识来源」。",
        "Nobody wrote a rule. Co-occurrence statistics push interchangeable words together — the embedding layer’s only source of knowledge.",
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
        "注意力 = 每个 token 向前文「借信息」。上排是提问的 query，下排是被看的 key，线越粗借得越多。下方矩阵每行和为 1。",
        "Attention = each token “borrowing information” from context. Top row are the asking queries, bottom row the watched keys; thicker thread means more borrowed. Each matrix row sums to 1.",
      ),
    },
    {
      kind: "do",
      id: "loom-d1",
      body: b("点「看猫」，观察最后一个字向谁借。", "Tap “look at 猫 (cat)” and watch who the last token borrows from."),
      event: "query-set",
      match: (e) => (e.index as number) === (e.total as number) - 1,
      done: b(
        "「猫」能看到全句——它排最后，前面全是历史。三根线的粗细就是它的借用比例。",
        "「猫」 can see the whole sentence — it is last, everything before is history. The three thread widths are its borrowing shares.",
      ),
    },
    {
      kind: "predict",
      id: "loom-guess",
      body: b("矩阵第一行（第一个字「我」）的分布必然长什么样？", "What must the first row (the first token 「我」) look like?"),
      choices: [
        b("权重全部压在自己身上", "All weight on itself"),
        b("均匀分给全句", "Spread evenly across the sentence"),
        b("主要看最后一个字", "Mostly on the last token"),
      ],
      answer: 0,
      why: b(
        "它看不见任何后文（第 07 课拆这张面具），softmax 里只剩自己一个候选，于是恒为 1。",
        "It cannot see anything after (chapter 07 takes that mask apart); softmax has only itself as a candidate, so it is always 1.",
      ),
    },
    {
      kind: "do",
      id: "loom-d2",
      body: b("把句子改成「今天天气好」（或任何别的话），看整张表当场重织。", "Change the sentence to 「今天天气好」 (or anything else) and watch the whole pattern re-weave live."),
      event: "text-set",
      match: (e) => (e.joined as string).length > 0 && e.joined !== "我爱猫",
      done: b(
        "权重不是查表背出来的，是拿当前这句话的 Q·K 现场算出来的。",
        "Weights are not memorized in a table — they are computed right now from this sentence’s Q·K.",
      ),
    },
    q("loom", "l1"),
    q("loom", "l2"),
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
        "这个分数过完 softmax，就决定「爱」从「猫」那里搬多少 V。",
        "After softmax, this score decides how much V 「爱」 borrows from 「猫」.",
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
        "找到了。注意：最高分只说明「最相关」，真正被搬走的内容仍然是 V，不是 K。",
        "Found it. Note: the top score only says “most relevant”; what actually moves is still V, not K.",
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
        "低温 = 放大差距，赢家通吃。训练里这意味着梯度几乎全死。",
        "Low temperature = amplified gaps, winner takes all. In training that means nearly dead gradients.",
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
      body: b("反过来，把 T 拉到最大 3.0，分布会趋向？", "In reverse, drag T up to 3.0 — the distribution tends toward?"),
      choices: [b("更尖锐", "Sharper"), b("接近均匀", "Nearly uniform"), b("保持不变", "Unchanged")],
      answer: 1,
      why: b(
        "高温抹平差距。生成时的 temperature 参数用的正是这一性质——低温保守，高温胡言。",
        "High temperature erases gaps. The generation-time temperature parameter exploits exactly this — cool and conservative vs hot and hallucinating.",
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
        "不注入位置信息，注意力就是词袋：「猫吃鱼」和「鱼吃猫」几乎无法区分。RoPE 把 Q/K 的每对维度当作复平面，按位置 m 旋转。",
        "Without positional information, attention is a bag of words: 「猫吃鱼」 vs 「鱼吃猫」 are nearly indistinguishable. RoPE treats pairs of Q/K dimensions as the complex plane and rotates by position m.",
      ),
    },
    {
      kind: "do",
      id: "rope-d1",
      body: b("把位置 m 拉到 12，看同一根向量被转到哪。", "Drag position m to 12 and watch the same vector rotate."),
      event: "pos-set",
      match: (e) => (e.m as number) === 12,
      done: b(
        "内容没变（长度不变），只有方向随位置走。位置是几何，不是新词。",
        "Content unchanged (length intact); only direction moves with position. Position is geometry, not a new word.",
      ),
    },
    {
      kind: "do",
      id: "rope-d2",
      body: b("拉回 m = 0，让两个表盘完全重合。", "Pull back to m = 0 until the two clock faces overlap."),
      event: "pos-set",
      match: (e) => (e.m as number) === 0,
      done: b(
        "位置 0 = 不转。任意两个位置的夹角差 = 相对距离，而点积恰好只吃这个差。",
        "Position 0 = no rotation. The angle difference between any two positions = relative distance — and the dot product consumes exactly that difference.",
      ),
    },
    {
      kind: "predict",
      id: "rope-guess",
      body: b("RoPE 之后，Q·K 的分数主要依赖什么？", "After RoPE, Q·K scores mainly depend on?"),
      choices: [
        b("绝对位置编号", "Absolute position numbers"),
        b("相对距离 i − j", "Relative distance i − j"),
        b("词表 id 的大小", "Vocabulary id values"),
      ],
      answer: 1,
      why: b(
        "Q 转 i·θ，K 转 j·θ，内积只剩 (i−j)·θ。这就是它长上下文外推比绝对位置好做的原因。",
        "Q rotates by i·θ, K by j·θ; the inner product keeps only (i−j)·θ. That is why long-context extrapolation is easier than with absolute positions.",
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
        "没有这条高速公路，每层都必须完美转述前一层的一切。深度一大，信号和梯度都会消散。",
        "Without the highway, every layer must perfectly restate everything from before. Depth makes both signal and gradients evaporate.",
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
        "低温下几乎总选最高的柱子——这就是「贪心」。T 只作用在最后的词表分布上，不改注意力。",
        "At low temperature it nearly always picks the tallest bar — that is “greedy”. T only acts on the final vocabulary distribution, never on attention.",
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
        "KV cache ≈ 层数 × 头数 × 序列长 × dₖ × 2，随历史线性膨胀。长上下文的显存瓶颈几乎都在这。",
        "KV cache ≈ layers × heads × sequence × dₖ × 2, growing linearly with history. Nearly the whole long-context memory bottleneck is here.",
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
        "同一套 Transformer，三种数据配方：预训练学世界，SFT 学听话，对齐学分寸。实验台上点开三个阶段，看各自真正改的是什么。",
        "One Transformer, three data recipes: pretraining learns the world, SFT learns obedience, alignment learns judgment. Open the three stages on the bench and see what each truly changes.",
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
      body: b("再点开「对齐」阶段。", "Now open the “Alignment” stage."),
      event: "phase-viewed",
      match: (e) => e.id === "rl",
      done: b(
        "这一步才真正改目标：在好回答和坏回答之间拉开差距，而不是再学一遍语言。",
        "This step truly changes the objective: widen the gap between good and bad answers, rather than relearn the language.",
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
        "多语言模型词表大，光 embedding 一项就能吃掉 1B+ 参数。Qwen 的词表就在这个量级。",
        "Multilingual models have big vocabularies; embeddings alone can eat 1B+ parameters. Qwen’s vocabulary is in this range.",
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
