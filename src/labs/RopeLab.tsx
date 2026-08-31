import { useState } from "react";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { rope } from "../lib/tensor";

function Rot({ vec, pos }: { vec: number[]; pos: number }) {
  const r = rope([vec[0]!, vec[1]!, 0, 0, 0, 0, 0, 0], pos);
  const x = r[0]!;
  const y = r[1]!;
  return (
    <g>
      <line x1="80" y1="80" x2={80 + x * 54} y2={80 - y * 54} stroke="#e07a3d" strokeWidth="3" />
      <circle cx={80 + x * 54} cy={80 - y * 54} r="5" fill="#1a1824" />
    </g>
  );
}

export function RopeLab({ onEvent }: LabProps) {
  useLang();
  const [pos, setPos] = useState(1);
  const vec = [1, 0];
  return (
    <div>
      <div className="lab-toolbar">
        <label className="range">
          {pick({ zh: "位置 m", en: "Position m" })}={pos}
          <input
            type="range"
            min={0}
            max={12}
            value={pos}
            onChange={(e) => {
              const m = Number(e.target.value);
              setPos(m);
              onEvent?.({ type: "pos-set", m });
            }}
          />
        </label>
      </div>
      <p className="note">
        {pick({
          zh: "同一根向量（1,0）在不同位置被旋转。注意力的 Q·K 吃到的是夹角差，也就是相对距离。",
          en: "The same vector (1,0) rotated at different positions. Attention’s Q·K consumes only the angle difference — the relative distance.",
        })}
      </p>
      <div className="compare">
        <div className="col">
          <h4>{pick({ zh: "位置 0", en: "Position 0" })}</h4>
          <svg viewBox="0 0 160 160" width="100%" height="160">
            <circle cx="80" cy="80" r="54" fill="none" stroke="#c9cfd8" />
            <Rot vec={vec} pos={0} />
          </svg>
        </div>
        <div className="col">
          <h4>
            {pick({ zh: "位置", en: "Position" })} {pos}
          </h4>
          <svg viewBox="0 0 160 160" width="100%" height="160">
            <circle cx="80" cy="80" r="54" fill="none" stroke="#c9cfd8" />
            <Rot vec={vec} pos={pos} />
          </svg>
        </div>
      </div>
    </div>
  );
}
