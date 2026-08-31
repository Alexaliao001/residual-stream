import { useMemo, useState } from "react";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { softmax } from "../lib/tensor";

const BASE = [0.4, 1.1, 0.2, 2.0, -0.3];
const LABELS = ["鱼", "猫", "的", "。", "我"];

export function SoftmaxLab({ onEvent }: LabProps) {
  useLang();
  const [temp, setTemp] = useState(1);
  const [dim, setDim] = useState(1);
  const scaled = useMemo(() => BASE.map((x) => (x * Math.sqrt(dim)) / temp), [temp, dim]);
  const probs = softmax(scaled);

  return (
    <div>
      <div className="lab-toolbar">
        <label className="range">
          T={temp.toFixed(2)}
          <input
            type="range"
            min={0.2}
            max={3}
            step={0.05}
            value={temp}
            onChange={(e) => {
              const t = Number(e.target.value);
              setTemp(t);
              onEvent?.({ type: "temp-set", t });
            }}
          />
        </label>
        <label className="range">
          {pick({ zh: "模拟 dₖ", en: "Simulated dₖ" })}={dim}
          <input
            type="range"
            min={1}
            max={256}
            step={1}
            value={dim}
            onChange={(e) => {
              const d = Number(e.target.value);
              setDim(d);
              onEvent?.({ type: "dim-set", d });
            }}
          />
        </label>
      </div>
      <p className="formula">
        softmax(z / T){pick({
          zh: "，并把分数乘以 √dₖ 来模拟「维度变大、点积变凶」",
          en: " — scores are also multiplied by √dₖ to simulate “bigger dimension, fiercer dot product”",
        })}
      </p>
      <div className="bars">
        {LABELS.map((l, i) => (
          <div className="col" key={l}>
            <div className="fill" style={{ height: `${Math.max(6, probs[i]! * 110)}px` }} />
            <div className="lbl">
              {l}
              <br />
              {(probs[i]! * 100).toFixed(0)}%
            </div>
          </div>
        ))}
      </div>
      <p className="note" style={{ marginTop: 8 }}>
        {pick({
          zh: "把 dₖ 拉大且不除 √dₖ：分布变成一根针。这就是原论文要缩放的原因。T 才是生成时的温度。",
          en: "Raise dₖ without dividing by √dₖ: the distribution becomes a needle. That is why the original paper scales. T is the generation-time temperature.",
        })}
      </p>
    </div>
  );
}
