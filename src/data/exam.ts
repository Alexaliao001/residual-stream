import { b } from "../lib/bi";
import type { Question } from "../types";

export const EXAM: Question[] = [
  {
    id: "x1",
    prompt: b("给 decoder-only 模型输入 5 个 token，一次前向可以得到什么？", "Feed a decoder-only model 5 tokens. What can one forward pass produce?"),
    choices: [
      b("5 个位置各自的下一 token logits；生成通常使用最后位置", "Next-token logits at all 5 positions; generation usually uses the last"),
      b("5 个 token 的完整后续段落", "A complete continuation for all 5 tokens"),
      b("只能计算第一个位置的 logits", "Logits at only the first position"),
      b("输入的 token id 原样返回就是 logits", "The input token ids themselves are the logits"),
    ],
    answer: 0,
    why: b("位置可以并行前向计算；自回归生成通常从最后位置的分布采样，再追加新 token。", "Positions can be processed in parallel. Autoregressive generation usually samples from the last position, then appends a new token."),
  },
  {
    id: "x2",
    prompt: b("一个新 block 的某一维：输入 x=2，注意力增量 Δₐ=−0.5，随后 FFN 增量 Δf=0.25。两次残差相加后的值是？", "One dimension in a new block: input x=2, attention increment Δₐ=−0.5, then FFN increment Δf=0.25. What remains after both residual additions?"),
    choices: [
      b("0.25：只保留最后的 FFN 输出", "0.25: keep only the final FFN output"),
      b("1.5：只加注意力增量", "1.5: add only the attention increment"),
      b("1.75：2 − 0.5 + 0.25", "1.75: 2 − 0.5 + 0.25"),
      b("−0.25：只加两条支路", "−0.25: add only the two branches"),
    ],
    answer: 2,
    why: b("先 h=x+Δₐ=1.5，再 out=h+Δf=1.75。支路输出是增量，原主通道参与相加。", "First h=x+Δₐ=1.5, then out=h+Δf=1.75. Branch outputs are increments added to the main stream."),
  },
  {
    id: "x3",
    prompt: b("某行权重为 [0.25, 0.75]，Value 某一维是 [2, 6]。固定 Q、K 和掩码，只把第二个 Value 改为 10。这一维输出和权重会怎样？", "A row has weights [0.25, 0.75] and one Value dimension [2, 6]. Keep Q, K, and the mask fixed; change only the second Value to 10. What happens?"),
    choices: [
      b("权重改变，输出为 8", "Weights change; output is 8"),
      b("权重不变，输出仍是 5", "Weights stay fixed; output remains 5"),
      b("权重改变，输出仍是 5", "Weights change; output remains 5"),
      b("权重不变，输出变为 8", "Weights stay fixed; output becomes 8"),
    ],
    answer: 3,
    why: b("权重由 Q/K 与掩码决定，不读取 V。新输出 = 0.25×2 + 0.75×10 = 8，原来是 5。", "Weights depend on Q/K and the mask, not V. The new output is 0.25×2 + 0.75×10 = 8, up from 5."),
  },
  {
    id: "x4",
    prompt: b("一个没见过的四 token 序列：A / B / C / D。因果注意力里，位置 C 的可见性向量是哪一个？1 表示能看，0 表示不能看。", "A new four-token sequence: A / B / C / D. Which visibility vector applies at C under causal attention? 1 means visible; 0 means blocked."),
    choices: [
      b("[0, 0, 1, 1]", "[0, 0, 1, 1]"),
      b("[1, 1, 1, 0]", "[1, 1, 1, 0]"),
      b("[1, 1, 1, 1]", "[1, 1, 1, 1]"),
      b("[1, 1, 0, 0]", "[1, 1, 0, 0]"),
    ],
    answer: 1,
    why: b("C 能看过去的 A、B 和自己，不能看未来 D。这里是可见性掩码，不是概率；三个可见位置的最终权重才合计为 1。", "C can see A, B, and itself, but not future D. This is a visibility mask, not probabilities; the final weights over the three visible positions sum to 1."),
  },
  {
    id: "x5",
    prompt: b("保持一组 logits 不变，把温度从 0.5 调到 2，最稳妥的判断是？", "Keep logits fixed and raise temperature from 0.5 to 2. Which conclusion is safest?"),
    choices: [
      b("结果一定变正确", "The result becomes correct"),
      b("分布一定完全均匀", "The distribution becomes exactly uniform"),
      b("分布相对更平，但原始差距大时仍可能很尖", "It becomes relatively flatter, but large score gaps can still leave it sharp"),
      b("注意力的因果掩码会关闭", "The causal mask turns off"),
    ],
    answer: 2,
    why: b("softmax(logits/T) 在升温时缩小分数差距；有限温度不保证接近均匀，也不保证事实正确。", "Raising T in softmax(logits/T) reduces score gaps. Finite temperature guarantees neither near-uniformity nor factual correctness."),
  },
  {
    id: "x6",
    prompt: b("在同一层里，标准 FFN 如何处理各 token？", "How does a standard FFN handle tokens within one layer?"),
    choices: [
      b("每个位置独立计算；跨位置的信息已由注意力传入", "It computes independently at each position; attention has supplied cross-position information"),
      b("先把所有位置平均，再只算一次", "It averages all positions and computes once"),
      b("像注意力一样用 Q/K 在位置之间重新分配权重", "It redistributes weights across positions with Q/K, like attention"),
      b("只改变最后一个 token，训练时也是如此", "It changes only the last token, even during training"),
    ],
    answer: 0,
    why: b("标准 FFN 在每个位置应用同一套参数，不直接跨 token 混合。", "A standard FFN applies the same parameters at each position without directly mixing tokens."),
  },
  {
    id: "x7",
    prompt: b("为什么因果 decoder 可以复用过去各层的 K/V？", "Why can a causal decoder reuse past K/V in each layer?"),
    choices: [
      b("过去 token 不再参与注意力", "Past tokens no longer participate in attention"),
      b("K/V 与输入内容无关", "K/V do not depend on input content"),
      b("模型把过去的词表参数复制了下来", "The model copied past vocabulary parameters"),
      b("过去位置看不到新增未来，所以其 K/V 不因新增 token 而改变", "Past positions cannot see the new future, so appending a token does not change their K/V"),
    ],
    answer: 3,
    why: b("旧 K/V 仍被读取，但无需重算。缓存用内存换计算，新增 token 的 query 仍需访问可见历史。", "Old K/V are still read but need not be recomputed. Caching trades memory for compute; the new query still accesses visible history."),
  },
  {
    id: "x8",
    prompt: b("固定同一对 Q/K 内容向量。RoPE 的位置从 (i=1,j=3) 一起移到 (i=6,j=8)，点积会怎样？", "Keep the same Q/K content vectors fixed. Move their RoPE positions together from (i=1,j=3) to (i=6,j=8). What happens to the dot product?"),
    choices: [
      b("一定增大，因为位置编号更大", "It increases because positions are larger"),
      b("一定变成 0", "It becomes 0"),
      b("保持相同，因为相对位移没变", "It stays the same because relative displacement is unchanged"),
      b("只取决于 V 是否旋转", "It depends only on whether V rotates"),
    ],
    answer: 2,
    why: b("标准 RoPE 固定频率和内容时，位置因素只依赖 i−j。两组都是 −2。改变内容则仍可能改变点积。", "For standard RoPE with fixed frequencies and content, the positional factor depends on i−j. Both pairs give −2. Changing content can still change the dot product."),
  },
  {
    id: "x9",
    prompt: b("预训练与 SFT 使用相同 next-token loss，为什么行为仍可能不同？", "Why can behavior differ when pretraining and SFT use the same next-token loss?"),
    choices: [
      b("SFT 必须移除注意力", "SFT must remove attention"),
      b("训练数据与目标 token 的选择不同，例如指令后的示范回答", "Training data and the choice of target tokens differ, such as demonstrated answers after instructions"),
      b("SFT 不会更新权重", "SFT does not update weights"),
      b("相同 loss 保证最终行为相同", "The same loss guarantees the same final behavior"),
    ],
    answer: 1,
    why: b("目标形式相似不代表数据相同。示范会改变学习到的行为；奖励后训练还可以采用其他优化目标。", "Similar objective forms do not imply identical data. Demonstrations change learned behavior; reward-based post-training can use other objectives."),
  },
  {
    id: "x10",
    prompt: b("保持 Query 头数、层数、序列长和 dtype 不变，把 KV 头数从 8 减为 2，标准 KV cache 元素数会怎样？", "Keep query heads, layers, sequence length, and dtype fixed. Reduce KV heads from 8 to 2. What happens to standard KV cache size?"),
    choices: [
      b("变为原来的 1/4", "It becomes one quarter of the original"),
      b("不变，因为 Query 头数没变", "It stays unchanged because query heads did not change"),
      b("变为原来的 4 倍", "It becomes four times larger"),
      b("缓存不再需要保存 Value", "The cache no longer needs Values"),
    ],
    answer: 0,
    why: b("缓存随 KV 头数线性变化：2/8=1/4。这是 GQA 减少推理内存与带宽需求的来源之一。", "Cache size scales linearly with KV heads: 2/8=1/4. This is one way GQA reduces inference memory and bandwidth needs."),
  },
];
