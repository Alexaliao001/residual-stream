import { useMemo, useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { sampleCategorical } from "../lib/tensor";
import { TOY_VOCAB, embedTokens, nextTokenProbs, transformerBlock } from "../lib/tiny";

export function GenerateLab({ onEvent }: LabProps) {
  useLang();
  const [seq, setSeq] = useState<string[]>(["<bos>", "我"]);
  const [temp, setTemp] = useState(0.8);
  const [log, setLog] = useState<string[]>([]);
  const atLimit = seq.length >= 12;
  const lastStream = useMemo(() => {
    const xs = embedTokens(seq);
    const { out } = transformerBlock(xs, true);
    return out[out.length - 1]!;
  }, [seq]);
  const probs = nextTokenProbs(lastStream, temp);
  const ranked = TOY_VOCAB.map((t, i) => ({ t, p: probs[i]! }))
    .sort((a, b) => b.p - a.p)
    .slice(0, 6);

  function step() {
    if (atLimit) return;
    feedback.select();
    const i = sampleCategorical(probs, Math.random);
    const tok = TOY_VOCAB[i]!;
    setSeq((s) => [...s, tok]);
    setLog((l) =>
      [
        pick({
          zh: `采样到 ${tok}  (p=${(probs[i]! * 100).toFixed(1)}%)`,
          en: `sampled ${tok}  (p=${(probs[i]! * 100).toFixed(1)}%)`,
        }),
        ...l,
      ].slice(0, 6),
    );
    onEvent?.({ type: "sampled", token: tok, p: probs[i]!, t: temp });
  }

  return (
    <div>
      <div className="lab-toolbar">
        <button className="btn gold" onClick={step} disabled={atLimit}>
          {pick({ zh: "生成下一个", en: "Generate next" })}
        </button>
        <button
          className="chip"
          onClick={() => {
            feedback.tap();
            setSeq(["<bos>", "我"]);
            setLog([]);
            onEvent?.({ type: "reset" });
          }}
        >
          {pick({ zh: "重置", en: "Reset" })}
        </button>
        <label className="range">
          T={temp.toFixed(2)}
          <input
            type="range"
            min={0.2}
            max={2}
            step={0.05}
            value={temp}
            onChange={(e) => {
              const t = Number(e.target.value);
              setTemp(t);
              onEvent?.({ type: "temp-set", t });
            }}
          />
        </label>
      </div>
      {atLimit && <p className="note" role="status">{pick({ zh: "已到 12 个 token 的演示上限。点「重置」再试一次。", en: "The 12-token demonstration limit is reached. Reset to try again." })}</p>}
      <div className="token-row" style={{ margin: "8px 0" }}>
        {seq.map((t, i) => (
          <span className="token sel" key={`${t}-${i}`}>
            {t}
          </span>
        ))}
      </div>
      <p className="note">
        {pick({
          zh: "这是未训练的玩具权重，输出会像噪声——这本身就是课：架构会跑，智力在权重里。把 T 拉到 0.2，会更死盯当前最大项。",
          en: "These weights were never trained, so the output looks like noise — that itself is the lesson: the architecture runs; intelligence lives in the weights. Drag T to 0.2 and it stares at the current top bar.",
        })}
      </p>
      <div className="bars" style={{ marginTop: 10 }}>
        {ranked.map((d) => (
          <div className="col" key={d.t}>
            <div className="fill" style={{ height: `${Math.max(6, d.p * 110)}px` }} />
            <div className="lbl">{d.t}</div>
          </div>
        ))}
      </div>
      <p className="formula">
        {pick({
          zh: "本实验每一步重算前缀，未实现 KV cache。实际增量推理可复用每层过去的 K/V，只计算新位置；温度只改最后的采样分布。",
          en: "This experiment recomputes the prefix; it does not implement a KV cache. Incremental inference can reuse past K/V in each layer and compute the new position only. Temperature changes only the final sampling distribution.",
        })}
      </p>
      {log.map((l, i) => (
        <div className="note" key={i}>
          {l}
        </div>
      ))}
    </div>
  );
}
