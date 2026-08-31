import { useMemo, useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { addVec, fmt, heat } from "../lib/tensor";
import { embedTokens, greedyTokenize, attentionBlock, transformerBlock } from "../lib/tiny";

const STEPS = [
  { zh: "嵌入 x", en: "Embed x" },
  { zh: "Attn(Norm x)", en: "Attn(Norm x)" },
  { zh: "残差 x+Δₐ", en: "Residual x+Δₐ" },
  { zh: "FFN(Norm h)", en: "FFN(Norm h)" },
  { zh: "残差 h+Δf", en: "Residual h+Δf" },
];

export function BlockLab({ onEvent }: LabProps) {
  useLang();
  const [step, setStep] = useState(0);
  const tokens = greedyTokenize("我爱猫");
  const pos = tokens.length - 1;
  const snap = useMemo(() => {
    const x = embedTokens(tokens);
    const attn = attentionBlock(x.map((v) => v.slice()), true);
    const mid = x.map((v, i) => addVec(v, attn.projected[i]!));
    const block = transformerBlock(x, true);
    return { x, attn, mid, block };
  }, [tokens]);

  const stream =
    step === 0
      ? snap.x[pos]!
      : step === 1
        ? snap.attn.projected[pos]!
        : step === 2
          ? snap.mid[pos]!
          : step === 3
            ? snap.block.ff[pos]!
            : snap.block.out[pos]!;

  const max = Math.max(...stream.map(Math.abs), 0.2);

  return (
    <div>
      <div className="lab-toolbar">
        {STEPS.map((s, i) => (
          <button
            key={i}
            className={`chip ${i === step ? "on" : ""}`}
            onClick={() => {
              feedback.select();
              setStep(i);
              onEvent?.({ type: "stage-set", i });
            }}
          >
            {i + 1} {pick(s)}
          </button>
        ))}
      </div>
      <p className="note">
        {pick({
          zh: `只看最后一个 token「${tokens[pos]}」的 8 维残差流。注意力写增量，FFN 再写增量。主通道从不被覆盖，只被加上去。`,
          en: `Watching only the last token “${tokens[pos]}”: its 8-dim residual stream. Attention writes an increment, then FFN writes another. The main channel is never overwritten — only added to.`,
        })}
      </p>
      <div className="stream" style={{ marginTop: 12 }}>
        {stream.map((v, i) => (
          <div
            key={i}
            className="cell"
            style={{ background: heat(0.5 + v / (2 * max)) }}
            title={`d${i}=${v}`}
          >
            {fmt(v, 2)}
          </div>
        ))}
      </div>
      <p className="formula">
        x ← x + Attn(Norm(x))
        <br />
        x ← x + FFN(Norm(x))
      </p>
    </div>
  );
}
