import { useState, type CSSProperties } from "react";
import { heat, fmt } from "../lib/tensor";

type Props = {
  data: number[][];
  rowLabels?: string[];
  colLabels?: string[];
  asProb?: boolean;
  /** 逐行交错揭示（注意力教学时刻）；数据签名变化时重播 */
  reveal?: boolean;
  /** reveal 重播的触发签名（如当前词序列） */
  revealKey?: string;
  /** 悬停十字高亮（当前 query 行 / 当前 key 列） */
  crosshair?: { row: number; col?: number } | null;
};

export function Matrix({ data, rowLabels, colLabels, asProb, reveal, revealKey, crosshair }: Props) {
  const [hover, setHover] = useState<{ i: number; j: number } | null>(null);
  const finite = data.flat().filter((x) => Number.isFinite(x));
  const max = Math.max(0.001, ...finite.map((x) => Math.abs(x)));
  return (
    <div style={{ overflowX: "auto" }} onMouseLeave={() => setHover(null)}>
      <table className={`matrix${reveal ? " matrix-reveal" : ""}`}>
        {colLabels && (
          <thead>
            <tr>
              <th />
              {colLabels.map((c, j) => (
                <th
                  key={c}
                  className={
                    (crosshair && crosshair.col === j) || (hover && hover.j === j) ? "focus-cross" : undefined
                  }
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {data.map((row, i) => (
            <tr
              key={reveal ? `${revealKey ?? "r"}-${rowLabels?.[i] ?? ""}-${i}` : i}
              style={reveal ? ({ "--i": i } as CSSProperties) : undefined}
            >
              {rowLabels && (
                <th className={crosshair && crosshair.row === i ? "focus-cross" : undefined}>
                  {rowLabels[i]}
                </th>
              )}
              {row.map((v, j) => {
                const t = asProb
                  ? Math.max(0, v)
                  : Number.isFinite(v)
                    ? 0.5 + v / (2 * max)
                    : 0;
                const bg = Number.isFinite(v) ? heat(asProb ? v : t) : "#1a1824";
                const onGold = Number.isFinite(v) && (asProb ? v > 0.42 : t > 0.62);
                const cross =
                  (crosshair && crosshair.row === i) ||
                  (hover && (hover.i === i || hover.j === j));
                return (
                  <td
                    key={j}
                    style={{ background: bg, color: onGold ? "#1a120c" : "#f4f7fb" }}
                    title={String(v)}
                    className={cross ? "focus-cross" : undefined}
                    onMouseEnter={() => setHover({ i, j })}
                  >
                    {fmt(v, asProb ? 2 : 1)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
