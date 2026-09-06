import { useMemo, useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { dot, fmt } from "../lib/tensor";
import { embedTokens, greedyTokenize, projectQKV } from "../lib/tiny";

export function QKVLab({ onEvent }: LabProps) {
  useLang();
  const tokens = useMemo(() => greedyTokenize("我爱猫"), []);
  const { Q, K, V } = useMemo(() => projectQKV(embedTokens(tokens)), [tokens]);
  const maxScore = useMemo(() => {
    let m = -Infinity;
    for (const q of Q) for (const k of K) m = Math.max(m, dot(q, k));
    return m;
  }, [Q, K]);
  const [i, setI] = useState(0);
  const [j, setJ] = useState(0);

  function setPair(ni: number, nj: number) {
    feedback.select();
    setI(ni);
    setJ(nj);
    const score = dot(Q[ni]!, K[nj]!);
    onEvent?.({
      type: "pair-set",
      qi: ni,
      kj: nj,
      score,
      isMax: score >= maxScore - 1e-9,
    });
  }

  const score = dot(Q[i]!, K[j]!);

  return (
    <div>
      <p className="note">
        {pick({
          zh: "使用未训练的演示权重，不代表真实语义。句子固定为「我爱猫」。左列选谁提问（Q），右列选谁被匹配（K），读点积。V 不参与匹配，只等着被加权运走。",
          en: "These untrained demonstration weights do not represent learned semantics. The sentence is fixed: 我爱猫 (“I love cat”). Left column picks who asks (Q), right picks who is matched (K), and you read the dot product. V never matches — it just waits to be carried away, weighted.",
        })}
      </p>
      <div className="compare">
        <div className="col">
          <h4>{pick({ zh: "Query 我在找", en: "Query — what I seek" })}</h4>
          {tokens.map((t, idx) => (
            <button key={t} className={`chip ${idx === i ? "on" : ""}`} onClick={() => setPair(idx, j)}>
              {t} Q={Q[idx]!.slice(0, 3).map((x) => fmt(x, 1)).join(" ")}…
            </button>
          ))}
        </div>
        <div className="col">
          <h4>{pick({ zh: "Key 我的标签", en: "Key — my label" })}</h4>
          {tokens.map((t, idx) => (
            <button key={t} className={`chip ${idx === j ? "on" : ""}`} onClick={() => setPair(i, idx)}>
              {t} K={K[idx]!.slice(0, 3).map((x) => fmt(x, 1)).join(" ")}…
            </button>
          ))}
        </div>
      </div>
      <p className="formula">
        Q(<b>{tokens[i]}</b>) · K(<b>{tokens[j]}</b>) = <b>{fmt(score, 2)}</b>
        {score >= maxScore - 1e-9 ? pick({ zh: "  ← 全场最高", en: "  ← highest in the room" }) : ""}
        <br />
        Value({tokens[j]}) = [{V[j]!.slice(0, 4).map((x) => fmt(x, 1)).join(", ")}…]
      </p>
      <p className="note">
        {pick({
          zh: "图书馆：左边是检索词，右边是书脊。匹配上以后，拿走的是书页（V），不是书脊。",
          en: "Library: the left is your search term, the right is the spine. Once matched, you take the pages (V), not the spine.",
        })}
      </p>
    </div>
  );
}
