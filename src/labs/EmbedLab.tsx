import { useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { cosine } from "../lib/tensor";
import { EMBED_2D } from "../lib/tiny";

const WORDS = Object.keys(EMBED_2D);

export function EmbedLab({ onEvent }: LabProps) {
  useLang();
  const [a, setA] = useState("我");
  const [b, setB] = useState("你");
  const va = EMBED_2D[a]!;
  const vb = EMBED_2D[b]!;
  const sim = cosine(va, vb);

  function pickWord(w: string) {
    if (w === a || w === b) return;
    feedback.select();
    const na = b;
    const nb = w;
    setA(na);
    setB(nb);
    onEvent?.({
      type: "pair-set",
      a: na,
      b: nb,
      cos: cosine(EMBED_2D[na]!, EMBED_2D[nb]!),
    });
  }

  return (
    <div>
      <p className="note">
        {pick({
          zh: "点两个词看余弦相似度。靠近 ≈ 训练数据里用法相近。这是手工 2 维地图，真模型是几千维。",
          en: "Tap two words to see cosine similarity. Close ≈ similar usage in training data. This is a hand-made 2D map; real models are thousands of dimensions.",
        })}
      </p>
      <svg className="plane" viewBox="-1.2 -1.2 2.4 2.4" role="img" aria-label={pick({ zh: "二维 embedding 平面", en: "2D embedding plane" })}>
        <line x1="-1.2" y1="0" x2="1.2" y2="0" stroke="#c9cfd8" />
        <line x1="0" y1="-1.2" x2="0" y2="1.2" stroke="#c9cfd8" />
        <line x1={va[0]} y1={-va[1]} x2={vb[0]} y2={-vb[1]} stroke="#e07a3d" strokeWidth="0.03" />
        {WORDS.map((w) => {
          const [x, y] = EMBED_2D[w]!;
          const sel = w === a || w === b;
          return (
            <g key={w} onClick={() => pickWord(w)} style={{ cursor: "pointer" }}>
              <circle cx={x} cy={-y} r={sel ? 0.07 : 0.045} fill={sel ? "#1a1824" : "#6d5cff"} />
              <text x={x + 0.08} y={-y + 0.04} fontSize="0.13" fill="#1a1824">
                {w}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="lab-toolbar">
        {WORDS.map((w) => (
          <button key={w} className={`chip ${w === a || w === b ? "on" : ""}`} onClick={() => pickWord(w)}>
            {w}
          </button>
        ))}
      </div>
      <p>
        cos({a}, {b}) = <b>{sim.toFixed(2)}</b>
      </p>
    </div>
  );
}
