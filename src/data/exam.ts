import { b } from "../lib/bi";
import type { Question } from "../types";

export const EXAM: Question[] = [
  {
    id: "x1",
    prompt: b("Decoder-only LLM 一次前向的输出是？", "One forward pass of a decoder-only LLM outputs?"),
    choices: [
      b("完整段落", "A complete paragraph"),
      b("每个位置一份下一 token 的 logits（生成时常取最后位置）", "Next-token logits per position (generation usually takes the last)"),
      b("语法树", "A syntax tree"),
      b("检索到的文档", "Retrieved documents"),
    ],
    answer: 1,
    why: b("生成循环在这个分布上采样。聊天界面把多次采样连成段落。", "The generation loop samples this distribution. The chat UI stitches many samples into paragraphs."),
  },
  {
    id: "x2",
    prompt: b("残差流最准确的比喻是？", "The most accurate metaphor for the residual stream?"),
    choices: [
      b("每层丢弃上一层的全部信息", "Each layer discards the previous layer’s information"),
      b("一条贯穿所有层的主通道，注意力和 FFN 往上面读写增量", "A main channel through every layer; attention and FFN read/write increments onto it"),
      b("只存注意力权重的缓冲区", "A buffer holding only attention weights"),
      b("词表本身", "The vocabulary itself"),
    ],
    answer: 1,
    why: b("x ← x + Δ。信息可以路过某层而不被毁掉。", "x ← x + Δ. Information can pass a layer without being destroyed."),
  },
  {
    id: "x3",
    prompt: b("Q·K 和 V 的分工？", "The division of labor between Q·K and V?"),
    choices: [
      b("都用于匹配", "Both are for matching"),
      b("Q·K 决定向谁看，V 是被混合的内容", "Q·K decides who to look at; V is the content being mixed"),
      b("V 决定向谁看", "V decides who to look at"),
      b("K 是输出", "K is the output"),
    ],
    answer: 1,
    why: b("匹配与搬运解耦。", "Matching and transport are decoupled."),
  },
  {
    id: "x4",
    prompt: b("因果掩码挡住的是？", "The causal mask blocks?"),
    choices: [
      b("过去的 token", "Past tokens"),
      b("未来的 token", "Future tokens"),
      b("自己", "Itself"),
      b("FFN 的隐藏层", "FFN hidden layers"),
    ],
    answer: 1,
    why: b("自回归：不能偷看将要预测的字。", "Autoregression: you cannot peek at what you are about to predict."),
  },
  {
    id: "x5",
    prompt: b("除以 √d_k 是为了？", "Dividing by √d_k is for?"),
    choices: [
      b("压缩词表", "Compressing the vocabulary"),
      b("控制点积尺度，避免 softmax 饱和", "Controlling dot-product scale to keep softmax from saturating"),
      b("实现 RoPE", "Implementing RoPE"),
      b("Dropout", "Dropout"),
    ],
    answer: 1,
    why: b("点积方差随维度线性涨。", "Dot-product variance grows linearly with dimension."),
  },
  {
    id: "x6",
    prompt: b("同一层里，谁负责跨 token 通信？", "Within one layer, who handles cross-token communication?"),
    choices: [
      b("LayerNorm", "LayerNorm"),
      b("FFN", "The FFN"),
      b("注意力（残差把结果带走）", "Attention (residuals carry the result)"),
      b("Embedding 查表", "The embedding lookup"),
    ],
    answer: 2,
    why: b("FFN 是逐位置的。", "FFNs are position-wise."),
  },
  {
    id: "x7",
    prompt: b("KV cache 主要节省？", "The KV cache mainly saves?"),
    choices: [
      b("词表存储", "Vocabulary storage"),
      b("已过去位置的 K/V 重算，以及相应的注意力计算", "Recomputing past K/V and the attention that goes with it"),
      b("FFN 参数", "FFN parameters"),
      b("梯度", "Gradients"),
    ],
    answer: 1,
    why: b("用显存换时间。长上下文的显存瓶颈往往在 cache。", "Trading memory for time. The long-context memory bottleneck is usually the cache."),
  },
  {
    id: "x8",
    prompt: b("RoPE 让点积依赖什么？", "RoPE makes the dot product depend on?"),
    choices: [
      b("绝对位置编号的加法", "Adding absolute position numbers"),
      b("相对位置（旋转差）", "Relative position (rotation difference)"),
      b("词频", "Word frequency"),
      b("batch 大小", "Batch size"),
    ],
    answer: 1,
    why: b("Q、K 各转各的角，内积只剩相对角。", "Q and K each rotate by their own angle; the inner product keeps only the relative angle."),
  },
  {
    id: "x9",
    prompt: b("预训练 vs SFT？", "Pretraining vs SFT?"),
    choices: [
      b("公式完全不同", "Entirely different formulas"),
      b("常是同一种 next-token loss，数据从网页文本换成指令-回答", "Usually the same next-token loss; data switches from web text to instruction-answer pairs"),
      b("SFT 不更新 embedding", "SFT freezes embeddings"),
      b("预训练没有因果掩码", "Pretraining has no causal mask"),
    ],
    answer: 1,
    why: b("对齐阶段（DPO/RLHF）才明显改目标。", "Alignment stages (DPO/RLHF) are what visibly change the objective."),
  },
  {
    id: "x10",
    prompt: b("GQA 的工程动机？", "The engineering motivation for GQA?"),
    choices: [
      b("提高训练 loss", "Improve training loss"),
      b("缩小 KV cache", "Shrink the KV cache"),
      b("去掉 FFN", "Remove the FFN"),
      b("把模型改成编码器", "Turn the model into an encoder"),
    ],
    answer: 1,
    why: b("多组 query 共享较少的 KV 头。", "Multiple query groups share fewer KV heads."),
  },
];
