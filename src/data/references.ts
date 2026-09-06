const transformer = { title: "Attention Is All You Need", url: "https://arxiv.org/abs/1706.03762" };
const gpt2 = { title: "Language Models are Unsupervised Multitask Learners", url: "https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf" };
const reasoning = { title: "DeepSeek-R1", url: "https://arxiv.org/abs/2501.12948" };

export const REFERENCES: Record<string, { title: string; url: string }[]> = {
  predict: [gpt2, reasoning],
  token: [{ title: "SentencePiece", url: "https://github.com/google/sentencepiece" }],
  embed: [transformer],
  loom: [transformer],
  qkv: [transformer],
  softmax: [transformer],
  mask: [transformer],
  heads: [transformer, { title: "GQA", url: "https://arxiv.org/abs/2305.13245" }],
  rope: [{ title: "RoFormer", url: "https://arxiv.org/abs/2104.09864" }],
  block: [gpt2, transformer],
  generate: [{ title: "Transformers: Caching", url: "https://huggingface.co/docs/transformers/cache_explanation" }],
  train: [gpt2, reasoning],
  modern: [{ title: "GQA", url: "https://arxiv.org/abs/2305.13245" }],
};
