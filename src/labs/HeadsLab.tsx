import { useMemo, useState } from "react";
import { Matrix } from "../components/Matrix";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { attentionBlock, embedTokens, greedyTokenize } from "../lib/tiny";

export function HeadsLab({ onEvent }: LabProps) {
  useLang();
  const tokens = useMemo(() => greedyTokenize("我爱猫"), []);
  const { headOuts } = useMemo(() => attentionBlock(embedTokens(tokens), true), [tokens]);
  const [h, setH] = useState(0);

  function view(nh: number) {
    feedback.select();
    setH(nh);
    onEvent?.({ type: "head-viewed", h: nh });
  }

  return (
    <div>
      <div className="lab-toolbar">
        {headOuts.map((_, idx) => (
          <button key={idx} className={`chip ${h === idx ? "on" : ""}`} onClick={() => view(idx)}>
            {pick({ zh: `头 ${idx}`, en: `Head ${idx}` })}
          </button>
        ))}
        <span className="note">
          {pick({ zh: "未训练的演示参数：d_model=8，2 头，每头 4 维。切换对比。", en: "Untrained demonstration parameters: d_model=8, 2 heads, 4 dims each. Toggle to compare." })}
        </span>
      </div>
      <Matrix data={headOuts[h]!.weights} rowLabels={tokens} colLabels={tokens} asProb />
      <p className="note" style={{ marginTop: 10 }}>
        {pick({
          zh: "同一句「我爱猫」、同一条残差流，两个头借信息的花样不同——因为它们分到的是 W_Q/W_K/W_V 的不同切片。真模型常见 32 头，训练后会自发分工。",
          en: "Same sentence, same stream — the two heads borrow in different patterns, because each gets a different slice of W_Q/W_K/W_V. Real models often run 32 heads and specialize on their own.",
        })}
      </p>
    </div>
  );
}
