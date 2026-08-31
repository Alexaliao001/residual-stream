import { b } from "../lib/bi";
import type { Bi } from "../types";

export type Gloss = { term: string; en: string; def: Bi };

export const GLOSSARY: Gloss[] = [
  { term: "Token", en: "token", def: b("词表里的一个原子。模型看见的不是字，是 token id。", "One atom of the vocabulary. The model sees token ids, not characters.") },
  { term: "词表", en: "vocabulary", def: b("token 与整数 id 的双向映射，大小通常 32k–150k。", "Two-way mapping between tokens and integer ids, typically 32k–150k.") },
  { term: "残差流", en: "residual stream", def: b("贯穿各层的 d_model 维主通道。子模块只写增量。", "The d_model-wide main channel through all layers. Sub-modules only write increments.") },
  { term: "Logits", en: "logits", def: b("softmax 之前的裸分数。可正可负，没有概率的意义。", "Raw scores before softmax. Any sign; not yet probabilities.") },
  { term: "Softmax", en: "softmax", def: b("把一组实数变成和为 1 的正数。放大差距。", "Turns real numbers into positives summing to 1. Amplifies gaps.") },
  { term: "注意力", en: "attention", def: b("用 Q·K 得到权重，再混合 V。跨位置通信的主要器官。", "Q·K yields weights; they mix V. The main organ of cross-position communication.") },
  { term: "因果掩码", en: "causal mask", def: b("禁止位置 i 看见 j>i。自回归的物理隔离。", "Forbids position i from seeing j>i. The physical isolation of autoregression.") },
  { term: "d_model", en: "hidden size", def: b("残差流宽度。常见 2048–8192。", "Width of the residual stream. Commonly 2048–8192.") },
  { term: "d_k", en: "head dim", def: b("每个注意力头的通道数，常为 d_model / n_heads。", "Channels per attention head, usually d_model / n_heads.") },
  { term: "FFN / MLP", en: "feed-forward", def: b("位置独立的非线性 MLP。通常比注意力更耗参数。", "Position-wise nonlinear MLP. Usually consumes more parameters than attention.") },
  { term: "Pre-LN", en: "pre-norm", def: b("先归一化再进子层。现代 LLM 默认，训练更稳。", "Normalize before each sub-layer. The modern default; more stable training.") },
  { term: "RMSNorm", en: "RMSNorm", def: b("不做减均值，只按均方根缩放。Llama 默认。", "Skips mean subtraction; scales by root-mean-square only. Llama’s default.") },
  { term: "RoPE", en: "rotary PE", def: b("把 Q/K 按位置旋转，从而在点积里编码相对距离。", "Rotates Q/K by position, encoding relative distance inside the dot product.") },
  { term: "KV Cache", en: "KV cache", def: b("推理时缓存历史 Key/Value，避免每步重算过去。", "Caches past Keys/Values at inference so the past is never recomputed.") },
  { term: "GQA", en: "grouped-query", def: b("多组 Q 共享一组 K/V，用来压缩 cache。", "Several Q groups share one K/V set, shrinking the cache.") },
  { term: "SwiGLU", en: "SwiGLU", def: b("带 SiLU 门控的 FFN。Llama/Qwen 常用。", "FFN with SiLU gating. Common in Llama/Qwen.") },
  { term: "MoE", en: "mixture of experts", def: b("多个 FFN 专家，路由只激活少数。参数多、算力不一定多。", "Many FFN experts; routing activates a few. More parameters, not necessarily more compute.") },
  { term: "Teacher forcing", en: "teacher forcing", def: b("训练时喂正确答案作为输入，靠掩码避免偷看。", "Feeding ground-truth answers as input during training; the mask prevents peeking.") },
  { term: "SFT", en: "supervised fine-tune", def: b("在指令数据上继续 next-token 训练。", "Continued next-token training on instruction data.") },
  { term: "RLHF / DPO", en: "preference alignment", def: b("按人类偏好拉开好/坏回答，而不是再学语言。", "Separating good and bad answers by human preference — not relearning language.") },
  { term: "Temperature", en: "temperature", def: b("采样时除以 T 再 softmax。低则贪心，高则胡言。", "Divide logits by T before softmax. Low = greedy, high = rambling.") },
  { term: "Top-p", en: "nucleus", def: b("只在累积概率达到 p 的最小 token 集合里采样。", "Sample only from the smallest set whose cumulative probability reaches p.") },
];
