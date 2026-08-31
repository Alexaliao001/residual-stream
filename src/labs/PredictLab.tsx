import { useMemo, useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { softmax } from "../lib/tensor";
import { TOY_VOCAB } from "../lib/tiny";

const BIGRAM: Record<string, Record<string, number>> = {
  "<bos>": { 我: 3, 你: 2, 今天: 2, 猫: 1 },
  我: { 爱: 4, 很: 1, 吃: 1 },
  你: { 爱: 2, 很: 2 },
  爱: { 猫: 4, 狗: 2, 吃: 1 },
  猫: { 吃: 3, 的: 2, 很: 1 },
  狗: { 吃: 2, 的: 2 },
  吃: { 鱼: 5, 的: 1 },
  鱼: { 的: 2, "。": 3 },
  的: { 颜色: 3, "。": 1 },
  颜色: { 是: 4 },
  是: { 黑: 2, 白: 2, 好: 1 },
  今天: { 天气: 4 },
  天气: { 好: 4 },
  很: { 爱: 2, 好: 2 },
  好: { "。": 4 },
  黑: { 的: 1, "。": 3 },
  白: { 的: 1, "。": 3 },
  "。": { "<bos>": 1 },
};

const CHOICES = TOY_VOCAB.filter((t) => t !== "<bos>");

export function PredictLab({ onEvent }: LabProps) {
  useLang();
  const [seq, setSeq] = useState<string[]>(["<bos>", "我"]);
  const last = seq[seq.length - 1]!;
  const dist = useMemo(() => {
    const table = BIGRAM[last] ?? {};
    const logits = CHOICES.map((t) => table[t] ?? 0.15);
    const probs = softmax(logits, 0.7);
    return CHOICES.map((t, i) => ({ t, p: probs[i]! })).sort((a, b) => b.p - a.p);
  }, [last]);

  return (
    <div>
      <div className="lab-toolbar">
        <button
          className="chip"
          onClick={() => {
            feedback.tap();
            setSeq(["<bos>"]);
            onEvent?.({ type: "reset" });
          }}
        >
          {pick({ zh: "清空", en: "Clear" })}
        </button>
        <span className="note">
          {pick({
            zh: "点下面的词接龙。模拟的是 P(下一个 | 已经写出的)，不是独立聊天模块。",
            en: "Tap the words below to continue the chain. This simulates P(next | written so far), not a separate chat module.",
          })}
        </span>
      </div>
      <div className="token-row" style={{ marginBottom: 12 }}>
        {seq.map((t, i) => (
          <span className="token sel" key={`${t}-${i}`}>
            {t}
          </span>
        ))}
        <span className="token">?</span>
      </div>
      <div className="bars">
        {dist.slice(0, 8).map((d, rank) => (
          <div className="col" key={d.t}>
            <div className="fill" style={{ height: `${Math.max(6, d.p * 110)}px` }} />
            <button
              className="lbl token"
              onClick={() => {
                feedback.select();
                setSeq((s) => [...s, d.t].slice(-8));
                onEvent?.({ type: "pick", token: d.t, rank, p: d.p });
              }}
            >
              {d.t}
            </button>
          </div>
        ))}
      </div>
      <p className="note" style={{ marginTop: 10 }}>
        {pick({
          zh: "真模型的分布来自上千亿参数；这里用一张手工 bigram 表，只为让你看见「分布 → 选一个 → 再分布」。",
          en: "A real model’s distribution comes from hundreds of billions of parameters; here a hand-made bigram table exists only so you can see “distribution → pick one → next distribution”.",
        })}
      </p>
    </div>
  );
}
