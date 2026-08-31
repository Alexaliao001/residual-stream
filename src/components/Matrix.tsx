import { heat, fmt } from "../lib/tensor";

type Props = {
  data: number[][];
  rowLabels?: string[];
  colLabels?: string[];
  asProb?: boolean;
};

export function Matrix({ data, rowLabels, colLabels, asProb }: Props) {
  const finite = data.flat().filter((x) => Number.isFinite(x));
  const max = Math.max(0.001, ...finite.map((x) => Math.abs(x)));
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="matrix">
        {colLabels && (
          <thead>
            <tr>
              <th />
              {colLabels.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              {rowLabels && <th>{rowLabels[i]}</th>}
              {row.map((v, j) => {
                const t = asProb
                  ? Math.max(0, v)
                  : Number.isFinite(v)
                    ? 0.5 + v / (2 * max)
                    : 0;
                const bg = Number.isFinite(v) ? heat(asProb ? v : t) : "#1a1824";
                const onGold = Number.isFinite(v) && (asProb ? v > 0.42 : t > 0.62);
                return (
                  <td
                    key={j}
                    style={{ background: bg, color: onGold ? "#1a120c" : "#f4f7fb" }}
                    title={String(v)}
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
