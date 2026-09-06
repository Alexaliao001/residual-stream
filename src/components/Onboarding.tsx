import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";

export function Onboarding({
  onStart,
}: {
  onStart: (id: "loom" | "predict") => void;
}) {
  useLang();
  return (
    <div className="gate">
      <p className="kicker">{pick({ zh: "Transformer 交互入门", en: "An interactive introduction to Transformers" })}</p>
      <h1>
        {pick({
          zh: "亲手看懂，词与词怎样交换信息。",
          en: "See how tokens exchange information.",
        })}
      </h1>
      <p className="lede">
        {pick({
          zh: "适合已经用过大模型、懂一点代码的你。从一个注意力实验开始，逐步练习解释 attention、残差连接和逐词生成。",
          en: "For learners who have used LLMs and know a little code. Start with an attention experiment, then practice explaining attention, residual connections, and token-by-token generation.",
        })}
      </p>
      <div className="cta-row">
        <button data-testid="onboarding-attention" className="btn gold" onClick={() => { feedback.tap(); onStart("loom"); }}>
          {pick({ zh: "先试注意力实验 · 免费", en: "Try the attention experiment · free" })}
        </button>
        <button data-testid="onboarding-basics" className="btn ghost" onClick={() => { feedback.tap(); onStart("predict"); }}>
          {pick({ zh: "从基础开始", en: "Start with the basics" })}
        </button>
      </div>
      <p className="note">
        {pick({
          zh: "13 课，预计约 2 小时，可分次完成。前 4 课免费，含注意力实验；不需要配置开发环境。",
          en: "13 lessons, about 2 hours at your own pace. The first 4 lessons, including attention, are free. No development setup needed.",
        })}
      </p>
    </div>
  );
}
