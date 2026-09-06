import { b } from "../lib/bi";
import type { Chapter } from "../types";

export const CHAPTERS: Chapter[] = [
  {
    id: "predict",
    index: 1,
    title: b("预言机", "The Predictor"),
    kicker: b("生成从下一 token 开始", "Generation starts with the next token"),
    durationMin: 8,
    mapSlot: "unembed",
    lab: "predict",
    objectives: [
      b("用条件概率说出 LLM 在计算什么", "State what an LLM computes, in conditional-probability terms"),
      b("把「聊天」还原成「逐词续写」", "Reduce “chat” back to “token-by-token continuation”"),
    ],
    hook: b(
      "先看自回归语言模型的输出接口：根据已有上下文，计算下一个 token 的分布。复杂能力如何形成，还取决于网络计算、训练和推理过程。",
      "Start with an autoregressive language model’s output interface: a next-token distribution conditioned on context. Its capabilities also depend on network computation, training, and inference.",
    ),
    essence: [
      b(
        "本课的自回归 decoder 计算 P(下一个 token | 已经出现的 token)。",
        "The autoregressive decoder in this course computes P(next token | tokens so far).",
      ),
      b(
        "回答、推理过程和代码都可以逐 token 生成；这个输出形式不能说明模型只是模仿表面文字，也不保证推导正确。",
        "Answers, reasoning traces, and code can all be generated token by token. This output format neither means mere surface imitation nor guarantees correct reasoning.",
      ),
      b(
        "预训练通常提高语料中下一 token 的概率；后训练也可用偏好或可验证结果作为奖励。",
        "Pretraining usually raises the probability of observed next tokens; post-training may also use preferences or verifiable outcomes as rewards.",
      ),
    ],
    model: [
      b("输入：token 序列 x₁, x₂, …, xₜ₋₁", "Input: token sequence x₁, x₂, …, xₜ₋₁"),
      b("输出：词表上的一组 logits，经 softmax 变成概率", "Output: logits over the vocabulary, softmaxed into probabilities"),
      b("生成：按概率抽样（或取最大）得到 xₜ，再把 xₜ 接回去，循环", "Generation: sample (or argmax) xₜ, append it back, repeat"),
    ],
    intuition: b(
      "像一个只准看已经写下的字、必须猜下一笔的接龙选手。它很强，是因为接龙接了几千亿次。",
      "Like a word-chain player who may only see what is written so far. It is good because it has played hundreds of billions of rounds.",
    ),
    pitfall: b(
      "把「会聊天」理解成模型内部有一个独立的对话模块。对话只是把系统提示、历史、用户话拼成同一条 token 链。",
      "Assuming “can chat” means a chat module inside. Chat is just system prompt, history, and user message glued into one token chain.",
    ),
    transfer: b(
      "下次看到模型「突然胡说」，先问：在当前前缀下，胡说那个 token 的概率为什么会高？",
      "When a model suddenly hallucinates, ask: under this prefix, why is the probability of nonsense so high?",
    ),
    quiz: [
      {
        id: "p1",
        prompt: b("一次前向计算，decoder-only LLM 真正输出的是什么？", "In one forward pass, what does a decoder-only LLM actually output?"),
        choices: [
          b("整段完整答案", "The whole final answer"),
          b("词表上每个 token 作为「下一个」的分数（logits）", "A score (logit) for every vocab token as “the next one”"),
          b("一个表示「意思」的单独向量，再由另一个模块译成话", "A single “meaning” vector decoded elsewhere"),
          b("对用户意图的分类标签", "A classification of the user’s intent"),
        ],
        answer: 1,
        why: b(
          "一次前向可产生各输入位置的 logits；自回归生成通常使用最后位置，再采样并继续。",
          "A forward pass can produce logits at every input position. Autoregressive generation usually uses the last position, then samples and continues.",
        ),
      },
      {
        id: "p2",
        prompt: b("模型生成的中间推导，如何影响接下来的生成？", "How can generated intermediate reasoning affect later generation?"),
        choices: [
          b("中间推导生成后会自动消失", "Intermediate reasoning automatically disappears after generation"),
          b("它作为上下文影响后续 token 的分布，但不保证每一步正确", "It becomes context for later token distributions, without guaranteeing that every step is correct"),
          b("注意力层会先开会表决再发言", "Attention layers vote before answering"),
          b("softmax 本身就是推理引擎", "Softmax itself is a reasoning engine"),
        ],
        answer: 1,
        why: b(
          "生成的中间步骤进入上下文，可以帮助后续求解。有效推理可由训练和结果奖励增强；流畅的步骤本身不是正确性的证明。",
          "Intermediate steps enter context and can help solve a problem. Training and outcome rewards can improve reasoning; fluent steps alone do not prove correctness.",
        ),
      },
    ],
  },
  {
    id: "token",
    index: 2,
    title: b("切词", "Tokenizing"),
    kicker: b("文字 → 整数", "Text → integers"),
    durationMin: 8,
    mapSlot: "tokens",
    lab: "token",
    objectives: [
      b("解释 BPE 为什么既不是按字也不是按词", "Explain why BPE is neither character- nor word-based"),
      b("判断一段中文/英文大概会被切成怎样", "Predict roughly how a passage of Chinese/English gets split"),
    ],
    hook: b(
      "模型不认识「字」。它认识的是词表里大约几万到十几万个整数编号。怎么切，决定了它看见世界的粒度。",
      "The model does not know characters. It knows tens to hundreds of thousands of integer ids. How you slice text sets the granularity of its world.",
    ),
    essence: [
      b("Tokenizer 把字符串切成 token，再查表变成 id。", "A tokenizer splits text into tokens, then looks up each one’s id."),
      b(
        "BPE 训练反复合并语料中最常见的相邻对，起点可为字符或字节。SentencePiece 是支持 BPE、Unigram 等算法的工具，不是 BPE 的别名。",
        "BPE training repeatedly merges frequent adjacent pairs, starting from characters or bytes. SentencePiece is a toolkit supporting BPE, Unigram, and other algorithms, not another name for BPE.",
      ),
      b(
        "中文常按字或短词块切；英文会把 unhappiness 切成 un + happi + ness 这类子词。",
        "Chinese is often cut into characters or short word pieces; English splits unhappiness into un + happi + ness.",
      ),
    ],
    model: [
      b("词表 V：token → id 的双向字典", "Vocabulary V: a two-way dictionary between tokens and ids"),
      b("一条文本的「长度」对模型来说是 token 数，不是字数", "Text “length” means token count, not character count"),
      b("上下文窗口 = 一次能喂进去的 token 上限", "Context window = max tokens you can feed at once"),
    ],
    intuition: b(
      "像给语言做压缩字典：高频短语有专属编号，生僻组合用零件拼。模型的「阅读速度」按零件数计费。",
      "Like a compression dictionary: frequent phrases get their own codes; rare combos are assembled from parts. Reading speed is billed in parts.",
    ),
    pitfall: b(
      "以为一个汉字 = 一个 token，或一个英文单词 = 一个 token。空格、标点、代码缩进都会变成 token，也占窗口。",
      "Assuming 1 character = 1 token, or 1 word = 1 token. Spaces, punctuation, code indentation all become tokens and consume the window.",
    ),
    transfer: b(
      "看到「这段 prompt 太长」，去数的是 token，不是你肉眼看到的字数。",
      "When a prompt is “too long”, count tokens — not the characters your eyes see.",
    ),
    quiz: [
      {
        id: "t1",
        prompt: b("BPE 反复做的基本操作是什么？", "What basic operation does BPE repeat?"),
        choices: [
          b("按空格切词", "Split on spaces"),
          b("把语料里最常见的相邻 token 对合并成新 token", "Merge the most common adjacent token pair in the corpus into a new token"),
          b("用语法树决定切分", "Use a grammar tree to decide splits"),
          b("随机把字符组成块", "Group characters randomly"),
        ],
        answer: 1,
        why: b("BPE 是频率驱动的合并。这就是子词的来源。", "BPE is frequency-driven merging — the origin of subwords."),
      },
      {
        id: "t2",
        prompt: b("代码里的空格是否占用上下文长度？", "Does whitespace in code take up context length?"),
        choices: [
          b("空格对模型不可见，这个说法不成立", "Spaces are invisible to the model; the claim is false"),
          b("空白通常也被编码，占多少 token 取决于具体 tokenizer", "Whitespace is usually encoded too; its token count depends on the tokenizer"),
          b("只有换行符算 token", "Only newlines count as tokens"),
          b("Tokenizer 会自动丢掉空白", "Tokenizers drop whitespace automatically"),
        ],
        answer: 1,
        why: b(
          "空白是真实输入。这就是为什么有的模型专门优化代码 tokenizer。",
          "Whitespace is real input — which is why some models ship code-optimized tokenizers.",
        ),
      },
    ],
  },
  {
    id: "embed",
    index: 3,
    title: b("向量", "Vectors"),
    kicker: b("整数 → 点", "Integers → points"),
    durationMin: 8,
    mapSlot: "embed",
    lab: "embed",
    objectives: [
      b("说明 embedding 是可学习的查找表", "Describe embeddings as a learned lookup table"),
      b("用余弦相似度读出「靠近」意味着什么", "Read what “close” means via cosine similarity"),
    ],
    hook: b(
      "id=17 对网络毫无几何意义。Embedding 把每个 id 变成 d 维向量，于是「相近」第一次有了距离。",
      "id=17 has no geometric meaning. Embeddings turn each id into a d-dimensional vector, so “close” finally has distance.",
    ),
    essence: [
      b("Embedding 矩阵 E 的形状是 |V| × d。第 i 行就是 token i 的向量。", "The embedding matrix E has shape |V| × d. Row i is token i’s vector."),
      b("训练会移动这些点：一起出现、可替换的 token 往往被推近。", "Training moves these points: tokens that co-occur or substitute for each other get pushed together."),
      b("输入这一步几乎没有计算，就是查表。智力还不在这里。", "This step is barely computation — just a table lookup. Intelligence is not here yet."),
    ],
    model: [
      b("x_id → E[id] ∈ ℝᵈ", "x_id → E[id] ∈ ℝᵈ"),
      b("d 就是残差流的宽度（d_model）", "d is the width of the residual stream (d_model)"),
      b("后面每一层都在这条 d 维通道上读写", "Every later layer reads and writes this d-dimensional channel"),
    ],
    intuition: b(
      "词表是一份目录，embedding 是把每个词钉到一张高维地图上。猫和狗靠近，不是有人写了规则，是数据把它们推到一起。",
      "The vocabulary is a catalogue; embeddings pin each word onto a high-dimensional map. Cat and dog sit close not by rule but because data pushed them there.",
    ),
    pitfall: b(
      "把 embedding 当成「已经理解语义模块」。它只是起点。真正的组合发生在后面的注意力和 FFN 里。",
      "Treating embeddings as “it already understands semantics”. It is just the start; composition happens in attention and FFNs.",
    ),
    transfer: b(
      "听到「d_model=4096」，那就是这条残差流有 4096 根并行电线。",
      "Hearing “d_model=4096”: the residual stream carries 4096 parallel wires.",
    ),
    quiz: [
      {
        id: "e1",
        prompt: b("Embedding 层对一个 token id 做了什么？", "What does the embedding layer do for a token id?"),
        choices: [
          b("跑一遍小型 Transformer", "Runs a tiny Transformer"),
          b("用 id 去矩阵里取一整行向量", "Fetches an entire row vector from the matrix by id"),
          b("计算与所有其他 token 的注意力", "Computes attention with every other token"),
          b("把它哈希成 0/1 比特", "Hashes it into 0/1 bits"),
        ],
        answer: 1,
        why: b("就是查表。矩阵乘法的特殊情形：one-hot × E。", "It is a lookup — the special case of one-hot × E."),
      },
      {
        id: "e2",
        prompt: b("两个 embedding 余弦相似度高，最稳妥的解读是？", "Two embeddings have high cosine similarity. The safest reading is?"),
        choices: [
          b("它们在训练数据的用法上经常可互换或共现", "They are often interchangeable or co-occurring in the training data"),
          b("它们的汉字长得像", "Their characters look alike"),
          b("它们一定是同义词，且模型保证这一点", "They must be synonyms, guaranteed by the model"),
          b("它们的 token id 相邻", "Their token ids are adjacent"),
        ],
        answer: 0,
        why: b("几何来自统计，不是来自词典定义。id 相邻毫无意义。", "Geometry comes from statistics, not dictionary definitions. Adjacent ids mean nothing."),
      },
    ],
  },
  {
    id: "loom",
    index: 4,
    title: b("对视", "The Loom"),
    kicker: b("Attention 直觉", "Attention, intuitively"),
    durationMin: 10,
    mapSlot: "attn",
    lab: "loom",
    objectives: [
      b("把注意力权重读成「这个 token 在向谁取信息」", "Read attention weights as “who this token borrows from”"),
      b("指出输出是 Value 的加权和", "State that the output is a weighted sum of Values"),
    ],
    hook: b(
      "一句「我爱猫」，第一个「我」能看见后面的「猫」吗？切换一张因果掩码，亲眼看未来的信息通路打开、再关闭。",
      "In “我爱猫” (“I love cat”), can the first token see the last one? Toggle the causal mask and watch paths to future tokens open and close.",
    ),
    essence: [
      b(
        "注意力产生一张 seq × seq 的权重表：每一行是一个 query token 对所有 key token 的分配。",
        "Attention produces a seq × seq weight table: each row is one query token’s allocation across all keys.",
      ),
      b("权重非负且一行和为 1（softmax）。", "Weights are non-negative and each row sums to 1 (softmax)."),
      b("新向量 = Σ 权重ᵢⱼ × Valueⱼ。它搬的是内容，不是权重本身。", "new vector = Σ wᵢⱼ × Valueⱼ. It moves content, not the weights."),
    ],
    model: [
      b("行 = 谁在看（query 位置）", "Rows = who is looking (query position)"),
      b("列 = 被看的人（key 位置）", "Columns = who is looked at (key position)"),
      b("格子越亮，借得越多", "Brighter cell = more borrowed"),
    ],
    intuition: b(
      "把句子当成织机上的经线。注意力是纬线：每一针都把若干根经线按比例织进当前位置。",
      "Think of the sentence as warp threads on a loom. Attention is the weft: each stitch weaves several threads into the current position.",
    ),
    pitfall: b(
      "以为注意力权重就是「模型在想这个词」。权重只说信息从哪来；思想写在 Value 和后续 FFN 里。",
      "Assuming attention weight means “the model is thinking about this word”. Weights only say where information comes from; the thought lives in Values and FFNs.",
    ),
    transfer: b(
      "看见可视化热力图时，先固定一行（谁在看），再读这一行的分布。",
      "When reading a heatmap, fix one row first (who is looking), then read that row’s distribution.",
    ),
    quiz: [
      {
        id: "l1",
        prompt: b("位置 i 的注意力输出，在计算上最准确的描述是？", "Computationally, the attention output at position i is?"),
        choices: [
          b("权重最大的那个 token 的副本", "A copy of the highest-weighted token"),
          b("所有位置 Value 向量按注意力权重的线性组合", "A linear combination of all Value vectors weighted by attention"),
          b("Query 向量本身", "The Query vector itself"),
          b("Key 的平均值", "The average of Keys"),
        ],
        answer: 1,
        why: b("softmax 给出混合系数，输出是 Value 的加权和。", "Softmax gives the mixing coefficients; the output is a weighted sum of Values."),
      },
      {
        id: "l2",
        prompt: b("热力图某一行加起来应该怎样？", "What should one row of the heatmap sum to?"),
        choices: [
          b("任意实数", "Any real number"),
          b("大约为 1（概率单纯形）", "About 1 (probability simplex)"),
          b("等于句子长度", "The sentence length"),
          b("必须有一个 1 和其余 0", "One 1 and the rest 0"),
        ],
        answer: 1,
        why: b(
          "softmax 保证一行是概率分布。可以尖锐，也可以平坦，但总和是 1。",
          "Softmax makes each row a probability distribution — sharp or flat, but summing to 1.",
        ),
      },
    ],
  },
  {
    id: "qkv",
    index: 5,
    title: b("三角色", "Three Roles"),
    kicker: b("Query · Key · Value", "Query · Key · Value"),
    durationMin: 10,
    mapSlot: "attn",
    lab: "qkv",
    objectives: [
      b("用检索比喻区分 Q / K / V", "Distinguish Q / K / V with the retrieval metaphor"),
      b("写出 Q、K、V 各自如何从残差流线性变出来", "Write how Q, K, V each come from the residual stream linearly"),
    ],
    hook: b(
      "同一个向量，被乘上三张不同的矩阵，就分裂成提问的人、目录卡、和书里的字。",
      "The same vector, multiplied by three different matrices, splits into the asker, the catalogue card, and the page itself.",
    ),
    essence: [
      b("Q = x W_Q：我在找什么。", "Q = x W_Q: what I am looking for."),
      b("K = x W_K：我的标签是什么，供别人匹配。", "K = x W_K: my label, for others to match against."),
      b("V = x W_V：匹配成功以后，我真正交出的内容。", "V = x W_V: what I actually hand over once matched."),
      b(
        "匹配用 Q·K，运输用 V。两件事分开，模型才能「因为 A 相关而搬运 B」。",
        "Matching uses Q·K; transport uses V. Splitting them lets the model “carry B because A is relevant”.",
      ),
    ],
    model: [
      b("W_Q, W_K, W_V 是三块可学习参数", "W_Q, W_K, W_V are three learned parameter blocks"),
      b("匹配分数 = Qᵢ · Kⱼ", "match score = Qᵢ · Kⱼ"),
      b("内容搬运与匹配解耦，这是注意力比「直接加权 x」更灵活的原因", "Decoupling content from matching is why attention beats “just weight x directly”"),
    ],
    intuition: b(
      "图书馆：你的查询词（Q）去对书脊标签（K）。对上了，你拿走的是书页（V），不是书脊本身。",
      "A library: your query (Q) checks the spine labels (K). When one matches, you take the pages (V), not the spine.",
    ),
    pitfall: b(
      "把 Q、K、V 想成三种不同的 token。它们是同一个 token 的三种投影。每个位置都同时拥有三种角色。",
      "Thinking Q, K, V are three kinds of tokens. They are three projections of the same token — every position holds all three roles at once.",
    ),
    transfer: b(
      "解释「这个词在注意那个词」时，补一句：匹配的是 Q·K，搬过来的是 V。",
      "When explaining “this word attends to that one”, add: Q·K does the matching; V is what moves.",
    ),
    quiz: [
      {
        id: "q1",
        prompt: b("为什么需要把 Key 和 Value 分开？", "Why keep Key and Value separate?"),
        choices: [
          b("为了让矩阵形状好看", "To make matrix shapes nicer"),
          b("匹配信号和被搬运的内容可以不同；相关不等于内容本身", "The match signal and the carried content can differ; relevance is not the content"),
          b("Key 只在训练时用，推理只用 Value", "Keys are training-only; inference uses Values"),
          b("softmax 不能吃 Value", "Softmax cannot consume Values"),
        ],
        answer: 1,
        why: b(
          "代词「它」的 Key 可能像「猫」，交出去的 Value 却是关于猫的属性。",
          "The pronoun “it” can have a Key like “cat” while handing over a Value about cat attributes.",
        ),
      },
      {
        id: "q2",
        prompt: b("Q、K、V 从哪里来？", "Where do Q, K, V come from?"),
        choices: [
          b("从词表里另查三张表", "Three extra vocabulary tables"),
          b("残差流里的 x 分别乘 W_Q / W_K / W_V", "The stream’s x multiplied by W_Q / W_K / W_V respectively"),
          b("位置编码直接充当 QKV", "Position encodings directly"),
          b("随机噪声", "Random noise"),
        ],
        answer: 1,
        why: b("它们是同一条残差流的三个线性读头。", "They are three linear read-heads on the same residual stream."),
      },
    ],
  },
  {
    id: "softmax",
    index: 6,
    title: b("尖峰", "The Spike"),
    kicker: b("缩放点积", "Scaled dot-product"),
    durationMin: 10,
    mapSlot: "attn",
    lab: "softmax",
    objectives: [
      b("写出 Attention(Q,K,V) 公式", "Write the Attention(Q,K,V) formula"),
      b("解释除以 √d_k 是为了稳住 softmax 的尺度", "Explain that dividing by √d_k stabilizes softmax scale"),
    ],
    hook: b(
      "公式只有一行。真正的陷阱是：未缩放点积的典型尺度随维度变大，softmax 可能过度集中，局部梯度变小。",
      "The formula is one line. The trap: unscaled dot products typically grow in magnitude with dimension, which can concentrate softmax and shrink its local gradients.",
    ),
    essence: [
      b("Attention(Q,K,V) = softmax(QKᵀ / √d_k) V", "Attention(Q,K,V) = softmax(QKᵀ / √d_k) V"),
      b(
        "若向量坐标是方差约 1 的随机数，点积的方差约等于 d_k。除以 √d_k 把尺度拉回常数。",
        "If coordinates are ~unit variance random numbers, dot-product variance ≈ d_k. Dividing by √d_k pulls the scale back to constant.",
      ),
      b("softmax 对尺度敏感：温度低或分数差距大时，分布可以接近 one-hot。", "Softmax is scale-sensitive: low temperature or large score gaps can make it approach one-hot."),
    ],
    model: [
      b("温度 T：logits / T 再 softmax。T→0 更贪心，T→∞ 更均匀", "Temperature T: softmax(logits / T). T→0 is greedy; T→∞ is uniform"),
      b("√d_k 是注意力内部的固定温度校准，不是生成时的 temperature", "√d_k is attention’s internal calibration, not the generation-time temperature"),
      b("数值上 −∞ 被 mask 掉的位置，softmax 权重为 0", "Positions masked to −∞ get softmax weight 0"),
    ],
    intuition: b(
      "一屋子人喊分贝不同。softmax 是把喊声变成「谁分到麦克风」。除以 √d_k 是怕房间太大，所有人都破音，只剩一个人被听见。",
      "A room of people shouting at different volumes. Softmax decides who gets the mic. Dividing by √d_k stops a huge room where everyone screams so only one voice survives.",
    ),
    pitfall: b(
      "把训练时的 √d_k 和推理采样的 temperature 当成一回事。前者稳定点积，后者控制选词随机性。",
      "Confusing the training-time √d_k with sampling temperature. One stabilizes dot products; the other controls sampling randomness."),
    transfer: b(
      "自己实现注意力时，检查点积的尺度：漏掉 scale 可能让 softmax 饱和，增加优化困难。",
      "When implementing attention, check dot-product scale: omitting the scale can saturate softmax and make optimization harder.",
    ),
    quiz: [
      {
        id: "s1",
        prompt: b("除以 √d_k 主要是为了什么？", "Dividing by √d_k is mainly for what?"),
        choices: [
          b("减少参数量", "Fewer parameters"),
          b("抵消点积随维度增大的方差，避免 softmax 过度尖锐", "Cancel the variance that grows with dimension, keeping softmax from over-sharpening"),
          b("让因果掩码生效", "Enable the causal mask"),
          b("把分数映射到 0 和 1 之间", "Map scores between 0 and 1"),
        ],
        answer: 1,
        why: b(
          "映射到 0–1 的是 softmax 自己。scale 管的是送进 softmax 之前的量级。",
          "Softmax itself maps to 0–1. The scale controls the magnitude fed into it.",
        ),
      },
      {
        id: "s2",
        prompt: b("把一组 logits 全部乘以 5 再 softmax，分布通常会？", "Multiply all logits by 5 before softmax — the distribution usually?"),
        choices: [
          b("不变", "Stays the same"),
          b("更尖锐，最大项更接近 1", "Gets sharper; the max nears 1"),
          b("更平坦", "Gets flatter"),
          b("变成均匀分布", "Becomes uniform"),
        ],
        answer: 1,
        why: b(
          "等效于降低温度。这正是 d_k 变大却不缩放时会发生的事。",
          "Equivalent to lowering temperature — exactly what happens when d_k grows without scaling.",
        ),
      },
    ],
  },
  {
    id: "mask",
    index: 7,
    title: b("面具", "The Mask"),
    kicker: b("因果掩码", "Causal masking"),
    durationMin: 8,
    mapSlot: "attn",
    lab: "mask",
    objectives: [
      b("画出下三角可见的因果掩码", "Draw the lower-triangular causal mask"),
      b("说明训练时偷看未来会让 loss 造假", "Explain how peeking at the future fakes the training loss"),
    ],
    hook: b(
      "GPT 类模型是自回归的：写第 t 个词时，未来必须当它不存在。掩码把这个规则焊进矩阵。",
      "GPT-style models are autoregressive: when writing token t, the future must not exist. The mask welds this rule into the matrix.",
    ),
    essence: [
      b(
        "因果掩码：query i 不能看见 key j（j > i）。实现上把这些格子打成 −∞，再 softmax。",
        "Causal mask: query i cannot see key j when j > i. Implemented by setting those cells to −∞ before softmax.",
      ),
      b("训练和推理用同一张面具，所以训练时学到的习惯推理时还能用。", "Same mask at training and inference, so learned habits carry over."),
      b("BERT 那种双向编码器没有这张面具，所以不能直接拿来逐词生成。", "Bidirectional encoders like BERT have no such mask, so they cannot generate token-by-token."),
    ],
    model: [
      b("合法区域是下三角（含对角线：总能看见自己）", "The legal region is the lower triangle (diagonal included: you always see yourself)"),
      b("对角线 = 当前位置", "Diagonal = current position"),
      b("生成时每次只多开放一列，等价于序列变长一格", "Generation opens one column at a time — the sequence grows by one"),
    ],
    intuition: b(
      "闭卷考试。如果训练时把答案印在卷子右边，分数会很好看，但没学会预测。",
      "A closed-book exam. Printing the answers on the right side makes scores look great but teaches nothing about prediction.",
    ),
    pitfall: b(
      "以为掩码只在推理需要。训练更需要：否则模型抄袭右侧 token，loss 虚低，一上线就不会说话。",
      "Thinking masking is only needed at inference. Training needs it more: without it the model copies the right side, loss drops falsely, and deployment fails.",
    ),
    transfer: b(
      "看到「decoder-only」四个字，就应想到这张下三角面具。",
      "Hearing “decoder-only”, picture the lower-triangular mask.",
    ),
    quiz: [
      {
        id: "m1",
        prompt: b("因果掩码在分数矩阵上做了什么？", "What does the causal mask do to the score matrix?"),
        choices: [
          b("把上三角（未来）设为 −∞", "Sets the upper triangle (future) to −∞"),
          b("把整行归一化", "Normalizes each row"),
          b("删掉 Value", "Deletes the Values"),
          b("随机丢掉 10% 的格子", "Randomly drops 10% of cells"),
        ],
        answer: 0,
        why: b("−∞ 经过 softmax 变成 0 权重，未来被物理隔绝。", "−∞ becomes zero weight after softmax; the future is physically sealed off."),
      },
      {
        id: "m2",
        prompt: b("训练时若拿掉因果掩码，最直接的后果是？", "Remove the causal mask during training. The most direct consequence?"),
        choices: [
          b("模型会更擅长翻译", "The model becomes better at translation"),
          b("位置 i 能看见答案 token，下一词预测变得 trivial，学不到真本事", "Position i sees the answer token; next-token prediction becomes trivial and nothing real is learned"),
          b("softmax 无法计算", "Softmax cannot be computed"),
          b("参数量减半", "Parameters halve"),
        ],
        answer: 1,
        why: b(
          "这就是为什么 GPT 训练必须 masked，BERT 的 MLM 是另一种任务。",
          "Why GPT training must be masked; BERT’s MLM is a different task.",
        ),
      },
    ],
  },
  {
    id: "heads",
    index: 8,
    title: b("多头", "Many Heads"),
    kicker: b("并行的几种读法", "Parallel ways of reading"),
    durationMin: 9,
    mapSlot: "attn",
    lab: "heads",
    objectives: [
      b("说明多头是把 d_model 切开并行做注意力", "Describe multi-head as slicing d_model into parallel attentions"),
      b("解释 W_O 负责把各头拼回残差流", "Explain that W_O stitches heads back into the stream"),
    ],
    hook: b(
      "一种对视方式不够。有的头学语法，有的头学指代，有的头几乎谁也不看。把通道切开，让它们各看各的。",
      "One way of looking is not enough. Some heads learn syntax, some coreference, some hardly look at all. Split the channels and let each look its own way.",
    ),
    essence: [
      b("h 个头，每头维度 d_k = d_model / h（或再投影到更小的 d_k）。", "h heads, each d_k = d_model / h (or projected even smaller)."),
      b("各头独立算一套 QKV 与权重，再在特征维拼接，乘 W_O 写回。", "Each head computes its own QKV and weights, concatenated along features, then W_O writes back."),
      b("头之间不共享注意力图，这才叫「多头」。", "Heads do not share attention maps — that is what “multi-head” means."),
    ],
    model: [
      b("参数：每头一套 W_Q/W_K/W_V，加上共享的 W_O", "Parameters: per-head W_Q/W_K/W_V plus a shared W_O"),
      b("GQA / MQA：多组 Q 共享一组 K/V，用来减 KV cache", "GQA / MQA: multiple Q groups share K/V to shrink the KV cache"),
      b("拼接发生在特征维，不是在序列维", "Concatenation happens along features, not sequence"),
    ],
    intuition: b(
      "同一场音乐会，几只麦克风对着不同乐器。混音台（W_O）再合成一路声音写回残差流。",
      "One concert, several microphones aimed at different instruments. The mixing desk (W_O) merges them back into the stream.",
    ),
    pitfall: b(
      "以为 32 头就等于 32 个完整模型。头是瘦的。总计算量和「单头全维度」同阶，只是图案不同。",
      "Assuming 32 heads = 32 full models. Heads are thin; total compute matches one full-width head — only the pattern differs.",
    ),
    transfer: b(
      "读论文时看到 n_heads=32, d_model=4096，立刻算出 d_k=128。",
      "Seeing n_heads=32, d_model=4096 in a paper, immediately compute d_k=128.",
    ),
    quiz: [
      {
        id: "h1",
        prompt: b("多头注意力在哪一维把各头合起来？", "Along which dimension are heads combined?"),
        choices: [
          b("序列长度维，把句子复制 h 次", "Sequence length — the sentence is duplicated h times"),
          b("特征维拼接，再乘 W_O", "Feature dimension, then multiplied by W_O"),
          b("batch 维", "Batch dimension"),
          b("词表维", "Vocabulary dimension"),
        ],
        answer: 1,
        why: b("每个位置得到 h 段短向量，拼回 d_model。", "Each position gets h short vectors, concatenated back to d_model."),
      },
      {
        id: "h2",
        prompt: b("GQA 主要优化什么？", "What does GQA mainly optimize?"),
        choices: [
          b("让训练 loss 一定更低", "Guarantees lower training loss"),
          b("减少推理时要缓存的 Key/Value，降低显存和带宽", "Shrinks the Keys/Values cached at inference, cutting memory and bandwidth"),
          b("取消因果掩码", "Removes the causal mask"),
          b("把 FFN 变窄", "Narrows the FFN"),
        ],
        answer: 1,
        why: b(
          "Query 仍可多头，K/V 头变少。这是 Llama 2/3 长上下文能跑的关键之一。",
          "Queries stay multi-head; K/V heads shrink. A key reason Llama 2/3 long-context works.",
        ),
      },
    ],
  },
  {
    id: "rope",
    index: 9,
    title: b("位置", "Positions"),
    kicker: b("顺序从哪来", "Where order comes from"),
    durationMin: 10,
    mapSlot: "embed",
    lab: "rope",
    objectives: [
      b("区分内容与位置对注意力的影响", "Distinguish content and position effects on attention"),
      b("用二维旋转解释 RoPE 如何编码相对位置", "Use 2D rotation to explain how RoPE encodes relative position"),
    ],
    hook: b(
      "没有位置编码和掩码的自注意力会随输入排列一起重排。因果掩码也带来顺序结构；RoPE 则把相对位置直接写进 Q/K 的匹配。",
      "Self-attention without positional encoding or a mask reorders with its input. A causal mask also introduces order structure; RoPE explicitly adds relative position to Q/K matching.",
    ),
    essence: [
      b("绝对位置：把 p 的正弦/学习向量加到 embedding 上（原版 Transformer、GPT-2）。", "Absolute positions: add sinusoidal/learned vectors to embeddings (original Transformer, GPT-2)."),
      b(
        "RoPE：对 Q、K 的成对维度按位置旋转。固定内容向量时，点积中的位置因素只依赖相对距离 i−j；点积仍取决于内容。",
        "RoPE rotates paired Q/K dimensions by position. With content vectors fixed, the positional factor in the dot product depends on i−j; content still matters.",
      ),
      b("现代开源 LLM（Llama、Qwen、Mistral）几乎都用 RoPE。", "Nearly all modern open LLMs (Llama, Qwen, Mistral) use RoPE."),
    ],
    model: [
      b("旋转不改变向量长度，只改方向", "Rotation changes direction, never length"),
      b("不同维度对使用不同频率；角度会周期回绕，距离更远不一定夹角更大", "Dimension pairs use different frequencies; angles wrap, so greater distance does not always mean a larger angle"),
      b("长上下文往往靠调整 θ 基数（NTK / YaRN 等）", "Long context often tunes the θ base (NTK / YaRN, etc.)"),
    ],
    intuition: b(
      "给每个位置发一个时钟。两针的夹角告诉你「我们隔了多远」，而不需要把钟点数字写进内容本身。",
      "Each position gets a clock. The angle between two hands tells you “how far apart”, without writing the hour into the content.",
    ),
    pitfall: b(
      "以为位置编码是在词表里为「第 3 个词」单独设了一个 token。位置是几何，不是新词。",
      "Assuming position encoding adds a token for “the 3rd word”. Position is geometry, not a new word.",
    ),
    transfer: b(
      "看到模型吹 128k 上下文，先问它的位置方案是不是 RoPE 以及怎么外推。",
      "When a model claims 128k context, first ask about its positional scheme and extrapolation method.",
    ),
    quiz: [
      {
        id: "r1",
        prompt: b("不加位置编码、也不加掩码时，重排自注意力的输入会怎样？", "Without positional encoding or a mask, what happens when self-attention’s inputs are reordered?"),
        choices: [
          b("严格的句法解析器", "A strict syntax parser"),
          b("输出按同样的顺序重排（排列等变）", "Outputs reorder in the same way (permutation equivariance)"),
          b("卷积神经网络", "A convolutional network"),
          b("有限状态机", "A finite-state machine"),
        ],
        answer: 1,
        why: b("这里限定没有位置编码和掩码。因果 decoder 的掩码本身也能提供顺序信息，不能直接视为词袋。", "This assumes no positional encoding and no mask. A causal decoder’s mask also provides order information, so it is not simply a bag of words."),
      },
      {
        id: "r2",
        prompt: b("RoPE 作用在哪里？", "Where does RoPE apply?"),
        choices: [
          b("只加在最终 logits 上", "Only on the final logits"),
          b("对 Q 和 K 做按位置的二维旋转", "Position-dependent 2D rotations on Q and K"),
          b("替换掉 Value", "Replaces the Values"),
          b("只用于 FFN", "FFN only"),
        ],
        answer: 1,
        why: b("相对位置进入 Q·K 分数，Value 一般不转（常见实现）。", "Relative position enters the Q·K scores; Values are usually not rotated."),
      },
    ],
  },
  {
    id: "block",
    index: 10,
    title: b("一层", "One Layer"),
    kicker: b("残差流上的读写", "Read-modify-write on the stream"),
    durationMin: 12,
    mapSlot: "block",
    lab: "block",
    objectives: [
      b("按 Pre-LN 顺序走完一个 block", "Walk one block in Pre-LN order"),
      b("把残差连接说成「信息高速公路」", "Describe the residual connection as an information highway"),
    ],
    hook: b(
      "整座 LLM 几乎就是同一个积木重复 N 次。积木内部：归一化、注意力、残差、再归一化、FFN、再残差。",
      "A whole LLM is nearly one block repeated N times. Inside: norm, attention, residual; norm, FFN, residual.",
    ),
    essence: [
      b("残差流 x 是主通道。注意力和 FFN 是读出、加工、再写回的支路：x ← x + Δ。", "The residual stream x is the main channel. Attention and FFN are side branches: read, transform, write back: x ← x + Δ."),
      b("Pre-LN（现代主流）：先 LayerNorm/RMSNorm 再算支路，训练更稳。", "Pre-LN (modern default): norm first, then the branch. More stable training."),
      b("FFN 对每个位置独立，通常比注意力更宽，负责大量「记忆型」非线性变换。", "FFNs are position-wise, usually wider than attention, and hold much of the “memory-style” nonlinear transform."),
    ],
    model: [
      b("h = x + Attn(Norm(x))", "h = x + Attn(Norm(x))"),
      b("x' = h + FFN(Norm(h))", "x' = h + FFN(Norm(h))"),
      b("FFN 常见：GELU MLP，或 SwiGLU（门控）", "Common FFNs: GELU MLP, or gated SwiGLU"),
      b("层与层之间不另接循环，只是把 x' 交给下一层", "No recurrence between layers — x' simply passes to the next"),
    ],
    intuition: b(
      "残差流是一条总线。注意力是「向别人打听」，FFN 是「自己关上门运算」。层数 = 允许打听和运算的轮数。",
      "The stream is a bus. Attention is asking around; FFN is thinking behind closed doors. Depth = how many rounds of both you get.",
    ),
    pitfall: b(
      "以为去掉残差只是「少一条线」。深层网络失去残差通路，信息和梯度更难传递，优化通常更困难。",
      "Thinking removing residuals just “drops a wire”. Without residual paths in a deep network, information and gradients are harder to propagate, often making optimization more difficult.",
    ),
    transfer: b(
      "数参数时，FFN 往往占一半以上。注意力不是唯一的大头。",
      "When counting parameters, FFNs often dominate. Attention is not the only heavyweight.",
    ),
    quiz: [
      {
        id: "b1",
        prompt: b("Pre-LN 块的正确顺序是？", "The correct order inside a Pre-LN block is?"),
        choices: [
          b("Attn → Add → Norm → FFN → Add → Norm", "Attn → Add → Norm → FFN → Add → Norm"),
          b("Norm → Attn → Add → Norm → FFN → Add", "Norm → Attn → Add → Norm → FFN → Add"),
          b("FFN → Attn → Norm", "FFN → Attn → Norm"),
          b("只 Norm 一次放在最后", "A single Norm at the end"),
        ],
        answer: 1,
        why: b(
          "GPT-2 已使用 Pre-LN，Llama 使用 Pre-RMSNorm；2017 原版 Transformer 是 Post-LN。",
          "GPT-2 already used Pre-LN; Llama uses Pre-RMSNorm. The original 2017 Transformer used Post-LN.",
        ),
      },
      {
        id: "b2",
        prompt: b("FFN 与注意力的关键差别？", "The key difference between FFN and attention?"),
        choices: [
          b("FFN 在位置之间混合信息，注意力不混合", "FFN mixes across positions; attention does not"),
          b("注意力跨位置混合；FFN 同一层内各位置互不交换，只做深度非线性", "Attention mixes across positions; FFN never exchanges between positions, only deep per-position nonlinearity"),
          b("FFN 没有参数", "FFN has no parameters"),
          b("注意力没有非线性", "Attention has no nonlinearity"),
        ],
        answer: 1,
        why: b(
          "跨 token 通信几乎全靠注意力（以及残差把结果带走）。",
          "Cross-token communication is almost entirely attention (residuals carry the result along).",
        ),
      },
    ],
  },
  {
    id: "generate",
    index: 11,
    title: b("生成", "Generation"),
    kicker: b("循环、温度、缓存", "Loop, temperature, cache"),
    durationMin: 10,
    mapSlot: "sample",
    lab: "generate",
    objectives: [
      b("逐步模拟自回归循环", "Simulate the autoregressive loop step by step"),
      b("区分 temperature / top-p，并说出 KV cache 省了什么", "Distinguish temperature / top-p and state what the KV cache saves"),
    ],
    hook: b(
      "自回归生成通常从最后位置的 logits 采样一个 token，再把它接回去。过去各层的 K、V 可以缓存，避免重复计算。",
      "Autoregressive generation usually samples one token from the final position’s logits and appends it. Past K/V in each layer can be cached to avoid recomputation.",
    ),
    essence: [
      b(
        "循环：前缀 → 前向 → 对最后位置的 logits 采样 → append → 重复，直到 EOS 或长度上限。",
        "Loop: prefix → forward → sample from the last position → append → repeat, until EOS or length limit.",
      ),
      b("temperature 拉平或锐化分布；top-p 只在累积概率达 p 的核里采样。", "Temperature flattens or sharpens; top-p samples only inside the nucleus reaching cumulative probability p."),
      b(
        "KV cache：过去位置的 K、V 不随新 token 改变（因果），故可存下来，新步只算新行。",
        "KV cache: past K/V never change under causality, so store them and compute only the new row each step.",
      ),
    ],
    model: [
      b("无缓存：每步对整个前缀做 O(t²) 注意力", "No cache: O(t²) attention over the whole prefix every step"),
      b("有缓存：每步对新增位置做 O(t) 增量注意力", "With cache: O(t) incremental attention per step"),
      b("KV cache 字节数 ≈ batch × 层数 × KV 头数 × 序列长 × d_head × 2 × 每元素字节数", "KV cache bytes ≈ batch × layers × KV heads × sequence length × d_head × 2 × bytes per element"),
    ],
    intuition: b(
      "写小说时不必每加一句就把前面整本重读一遍——除非你把书合上。KV cache 就是把已读页夹着。",
      "When writing a novel you don’t reread everything for each new sentence — unless you close the book. The KV cache keeps the pages open.",
    ),
    pitfall: b(
      "以为 temperature 会改变已经算好的注意力。它只作用在最后的词表 softmax 上。",
      "Assuming temperature changes the computed attention. It only acts on the final vocabulary softmax.",
    ),
    transfer: b(
      "长对话变慢、占显存，第一嫌疑就是 KV cache 随历史线性膨胀。",
      "Long chats slowing down or eating memory? Prime suspect: the KV cache growing linearly with history.",
    ),
    quiz: [
      {
        id: "g1",
        prompt: b("KV cache 能成立的前提是？", "The KV cache works because?"),
        choices: [
          b("FFN 是线性的", "FFNs are linear"),
          b("因果注意力下，旧位置的 K/V 不依赖未来 token", "Under causal attention, old K/V never depend on future tokens"),
          b("词表很小", "The vocabulary is small"),
          b("没有残差连接", "There are no residual connections"),
        ],
        answer: 1,
        why: b("未来被掩码挡住，所以历史的键值是稳定的，可复用。", "The mask blocks the future, so historical keys/values stay stable and reusable."),
      },
      {
        id: "g2",
        prompt: b("temperature → 0 时，采样行为接近？", "As temperature → 0, sampling approaches?"),
        choices: [
          b("均匀随机", "Uniform randomness"),
          b("贪心取最大概率 token", "Greedy argmax"),
          b("beam search", "Beam search"),
          b("关闭 softmax", "Turning softmax off"),
        ],
        answer: 1,
        why: b("分布坍缩到 argmax。top-p=1 且 T=1 才是原始分布。", "The distribution collapses to argmax. top-p=1 with T=1 is the raw distribution."),
      },
    ],
  },
  {
    id: "train",
    index: 12,
    title: b("训练", "Training"),
    kicker: b("预训练 · 对齐", "Pretraining · alignment"),
    durationMin: 10,
    mapSlot: "train",
    lab: "train",
    objectives: [
      b("区分预训练、SFT、偏好对齐各自优化什么", "Distinguish what pretraining, SFT, and preference alignment each optimize"),
      b("指出 teacher forcing 如何并行训练", "Explain how teacher forcing enables parallel training"),
    ],
    hook: b(
      "架构是引擎，训练才是汽油配方。同一个 Transformer，下一词预训练和「按人类偏好说话」是不同的目标。",
      "Architecture is the engine; training is the fuel blend. The same Transformer treats next-token pretraining and “speak per human preference” as different objectives.",
    ),
    essence: [
      b("预训练：海量文本上的因果语言模型 loss，学世界统计与形式。", "Pretraining: causal LM loss on massive text — learning world statistics and form."),
      b("SFT：在指令-回答对上继续下一词预测，把「完成文档」拧成「遵循指令」。", "SFT: continued next-token prediction on instruction-answer pairs — turning “finish the document” into “follow the instruction”."),
      b("后训练：RLHF / DPO 可学习偏好；基于可验证奖励的 RL 也能增强数学、代码等求解行为。", "Post-training: RLHF / DPO can learn preferences; RL with verifiable rewards can also improve mathematical and coding problem-solving behavior."),
    ],
    model: [
      b("Teacher forcing：训练时右侧正确答案会被喂入，但有因果掩码，不能偷看", "Teacher forcing: the correct right side is fed in, but the causal mask prevents peeking"),
      b("因而一整句的每个位置可以并行算 loss", "So every position in the sentence gets its loss in parallel"),
      b("推理没有上帝给的右侧，必须真的一个一个采样", "Inference has no gifted right side — it must sample one by one"),
    ],
    intuition: b(
      "预训练从大规模数据学习；SFT 用示范指导行为；偏好或结果奖励让模型调整选择。这些阶段都可以改变能力与行为。",
      "Pretraining learns from large datasets; SFT teaches through demonstrations; preference or outcome rewards shape choices. These stages can change both capabilities and behavior.",
    ),
    pitfall: b(
      "许多助手模型先预训练再后训练。后训练不只是改口气：数据与奖励也能改善推理、工具使用和可靠性；效果取决于具体训练方案。",
      "Many assistant models are pretrained before post-training. Post-training can improve reasoning, tool use, and reliability, not just tone; effects depend on the training recipe.",
    ),
    transfer: b(
      "模型「会装专家但乱编事实」，多半是预训练学会了专家口吻的统计，而不是检索到了事实库。",
      "A model that “sounds expert but fabricates” learned the statistics of expert tone, not a fact database.",
    ),
    quiz: [
      {
        id: "tr1",
        prompt: b("预训练最常见的损失是？", "The most common pretraining loss is?"),
        choices: [
          b("图像分类交叉熵", "Image classification cross-entropy"),
          b("每个位置的下一 token 交叉熵", "Next-token cross-entropy at every position"),
          b("只对最后一个 token 计算损失", "Loss on the final token only"),
          b("BLEU", "BLEU"),
        ],
        answer: 1,
        why: b("每个位置都是一个分类问题，类别数 = 词表大小。", "Every position is a classification problem with vocabulary-sized classes."),
      },
      {
        id: "tr2",
        prompt: b("SFT 和预训练在计算形式上常常很像，真正改的是？", "SFT looks like pretraining mathematically. What really changes?"),
        choices: [
          b("注意力公式", "The attention formula"),
          b("数据分布：从「任意网页续写」变成「指令后接合格回答」", "The data distribution: from “any web continuation” to “instruction followed by a good answer”"),
          b("去掉 embedding", "Removing embeddings"),
          b("不再使用残差", "Dropping residuals"),
        ],
        answer: 1,
        why: b("还是 next-token loss，数据把行为拧向助手。", "Still next-token loss; the data turns the behavior toward assistant."),
      },
    ],
  },
  {
    id: "modern",
    index: 13,
    title: b("现代体", "The Modern Body"),
    kicker: b("Llama 这一路", "The Llama line"),
    durationMin: 10,
    mapSlot: "modern",
    lab: "modern",
    objectives: [
      b("对照 2017 原版与 2024 开源 LLM 的默认零件", "Contrast the 2017 original with the 2024 open-source defaults"),
      b("估算注意力与 FFN 的参数量级", "Estimate attention vs FFN parameter counts"),
    ],
    hook: b(
      "你在论文里看到的 Transformer 和你在 Qwen / Llama 里跑的已经不是同一套默认零件。积木还在，螺丝换了。",
      "The Transformer in the paper and the one running in Qwen / Llama no longer share the same default parts. Same blocks, new screws.",
    ),
    essence: [
      b("2017：Post-LN、绝对正弦位置、ReLU FFN、多头、encoder-decoder。", "2017: Post-LN, absolute sinusoidal positions, ReLU FFN, multi-head, encoder-decoder."),
      b("现代 decoder-only：Pre-RMSNorm、RoPE、SwiGLU、GQA、可选 MoE。", "Modern decoder-only: Pre-RMSNorm, RoPE, SwiGLU, GQA, optional MoE."),
      b("MoE：FFN 变成专家库，路由只点亮少数专家。参数暴涨，单 token 算量不按比例暴涨。", "MoE: FFNs become an expert bank; routing lights up a few. Parameters explode, per-token compute does not."),
    ],
    model: [
      b("Attn 参数 ≈ 4 · d · d（QKVO；GQA 会少 K/V）", "Attn params ≈ 4·d·d (QKVO; GQA reduces K/V)"),
      b("SwiGLU FFN ≈ 3 · d · d_ff，d_ff 常取 ~ 8/3 d 再对齐", "SwiGLU FFN ≈ 3·d·d_ff, with d_ff often ~8/3 d rounded"),
      b("总参数大致：词表 embedding + N × (attn + ffn + norm)；若输出头不与 embedding 绑定，还需再加一份 |V| × d", "Rough total: vocab embeddings + N × (attn + ffn + norms); add another |V| × d if the output head is untied"),
    ],
    intuition: b(
      "像汽车从化油器换到电喷：还是四个轮子，油耗、冷启动和能开多远已经换代。",
      "Like cars moving from carburetors to fuel injection: still four wheels, but efficiency, cold starts, and range changed generations.",
    ),
    pitfall: b(
      "用 2017 年的「encoder 做理解、decoder 做生成」去硬套 GPT。GPT 只有 decoder，理解也在同一条因果链里。",
      "Forcing 2017’s “encoder understands, decoder generates” onto GPT. GPT is decoder-only; understanding lives in the same causal chain.",
    ),
    transfer: b(
      "下次打开模型卡，按 Norm / PE / FFN / KV 头数四项把架构归类，而不是只看参数量。",
      "Next time you open a model card, classify by Norm / PE / FFN / KV-head count — not just parameter count.",
    ),
    quiz: [
      {
        id: "mo1",
        prompt: b("MoE 的核心交换是什么？", "The core trade-off of MoE is?"),
        choices: [
          b("用卷积替换注意力", "Replacing attention with convolutions"),
          b("用更多参数换、但每个 token 只激活部分 FFN 专家", "More parameters, but each token activates only a few FFN experts"),
          b("取消残差", "Removing residuals"),
          b("词表缩小", "Shrinking the vocabulary"),
        ],
        answer: 1,
        why: b(
          "所以会出现「万亿参数但推理算力像小得多的稠密模型」。",
          "Hence “trillion parameters but inference compute like a much smaller dense model”.",
        ),
      },
      {
        id: "mo2",
        prompt: b("RMSNorm 相对 LayerNorm 少了什么？", "Compared with LayerNorm, what does RMSNorm drop?"),
        choices: [
          b("全部可学习参数", "All learnable parameters"),
          b("减均值这一步，只按均方根缩放", "Mean subtraction — it only scales by root-mean-square"),
          b("残差连接", "Residual connections"),
          b("对 FFN 的输入", "The input to the FFN"),
        ],
        answer: 1,
        why: b(
          "更便宜，实践中与 Pre-Norm 搭配很稳，是 Llama 默认。",
          "Cheaper, stable in practice with Pre-Norm — Llama’s default.",
        ),
      },
    ],
  },
];

export function chapterById(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function nextChapter(id: string): Chapter | undefined {
  const i = CHAPTERS.findIndex((c) => c.id === id);
  return i >= 0 ? CHAPTERS[i + 1] : undefined;
}

export function prevChapter(id: string): Chapter | undefined {
  const i = CHAPTERS.findIndex((c) => c.id === id);
  return i > 0 ? CHAPTERS[i - 1] : undefined;
}
