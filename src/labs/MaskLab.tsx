import { useMemo, useState } from "react";
import { Matrix } from "../components/Matrix";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { scaledDotProductAttention } from "../lib/tensor";
import { embedTokens, greedyTokenize, projectQKV, splitHeads } from "../lib/tiny";

export function MaskLab({ onEvent }: LabProps) {
  useLang();
  const [causal, setCausal] = useState(true);
  const tokens = greedyTokenize("我爱猫吃鱼");

  function setMode(on: boolean) {
    feedback.select();
    setCausal(on);
    onEvent?.({ type: "causal-set", on });
  }
  const { weights, scores } = useMemo(() => {
    const { Q, K, V } = projectQKV(embedTokens(tokens));
    const q = splitHeads(Q)[0]!;
    const k = splitHeads(K)[0]!;
    const v = splitHeads(V)[0]!;
    return scaledDotProductAttention(q, k, v, causal);
  }, [tokens, causal]);

  return (
    <div>
      <div className="lab-toolbar">
        <button className={`chip ${causal ? "on" : ""}`} onClick={() => setMode(true)}>
          {pick({ zh: "因果掩码开", en: "Causal mask on" })}
        </button>
        <button className={`chip ${!causal ? "on" : ""}`} onClick={() => setMode(false)}>
          {pick({ zh: "关掉（作弊）", en: "Off (cheat)" })}
        </button>
      </div>
      <p className="note">
        {pick({
          zh: "使用未训练的演示权重。看上三角：开着时是 −∞ / 权重 0，任何字都看不见自己右边。关掉后，未来的字泄漏给前面——训练就作废了。",
          en: "Using untrained demonstration weights. Watch the upper triangle: with the mask on it is −∞ / weight 0 — no token sees its right side. Off, future tokens leak backward and training is void.",
        })}
      </p>
      <p style={{ marginTop: 8 }}>{pick({ zh: "分数（含掩码）", en: "Scores (masked)" })}</p>
      <Matrix data={scores} rowLabels={tokens} colLabels={tokens} />
      <p style={{ marginTop: 8 }}>{pick({ zh: "softmax 权重", en: "softmax weights" })}</p>
      <Matrix data={weights} rowLabels={tokens} colLabels={tokens} asProb />
    </div>
  );
}
