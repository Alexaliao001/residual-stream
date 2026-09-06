import { useEffect, useMemo, useRef, useState } from "react";
import { Matrix } from "../components/Matrix";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import { attentionBlock, embedTokens, greedyTokenize } from "../lib/tiny";

export function LoomLab({ onEvent }: LabProps) {
  useLang();
  const [text, setText] = useState("我爱猫");
  const [qi, setQi] = useState(0);
  const [causal, setCausal] = useState(true);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);
  const tokens = useMemo(() => {
    const t = greedyTokenize(text);
    return t.length ? t : ["我"];
  }, [text]);
  const attn = useMemo(() => {
    const xs = embedTokens(tokens);
    return attentionBlock(xs, causal, false);
  }, [tokens, causal]);
  const weights = attn.headOuts[0]!.weights;
  const safeQi = Math.min(qi, tokens.length - 1);

  useEffect(() => {
    if (!playing) return;
    timerRef.current = window.setInterval(() => {
      setQi((q) => {
        const next = q + 1;
        if (next >= tokens.length) {
          setPlaying(false);
          return q;
        }
        feedback.select();
        return next;
      });
    }, 1400);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [playing, tokens.length]);

  function setMask(on: boolean) {
    feedback.select();
    setCausal(on);
    setQi(0);
    setPlaying(false);
    onEvent?.({ type: "causal-set", on });
  }

  function selectQ(i: number) {
    feedback.select();
    setPlaying(false);
    setQi(i);
    onEvent?.({ type: "query-set", index: i, total: tokens.length });
  }

  function startPlay() {
    feedback.tap();
    if (playing) {
      setPlaying(false);
      return;
    }
    if (safeQi >= tokens.length - 1) setQi(0);
    setPlaying(true);
  }

  function stepOnce() {
    feedback.tap();
    setPlaying(false);
    const next = safeQi >= tokens.length - 1 ? 0 : safeQi + 1;
    setQi(next);
    onEvent?.({ type: "query-set", index: next, total: tokens.length });
  }

  return (
    <div>
      <div className="lab-toolbar">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            const v = e.target.value;
            setText(v);
            setQi(0);
            setPlaying(false);
            onEvent?.({ type: "text-set", joined: greedyTokenize(v).join("") });
          }}
          aria-label={pick({ zh: "句子", en: "Sentence" })}
        />
        <span className="play-ctl">
          <button type="button" className="btn small" onClick={startPlay}>
            {playing
              ? pick({ zh: "暂停", en: "Pause" })
              : pick({ zh: "▶ 逐行播放", en: "▶ Play row by row" })}
          </button>
          <button type="button" className="btn small ghost" onClick={stepOnce}>
            {pick({ zh: "单步", en: "Step" })}
          </button>
        </span>
        <span className="note">
          {pick({
            zh: "词表：我你猫狗很爱吃鱼的颜色是黑白今天天气好。",
            en: "Vocabulary: 我 你 猫 狗 很 爱 吃 鱼 的 颜色 是 黑 白 今天 天气 好 。 (Chinese toy words)",
          })}
        </span>
      </div>
      <div className="lab-toolbar">
        <button className={`chip ${causal ? "on" : ""}`} aria-pressed={causal} onClick={() => setMask(true)}>
          {pick({ zh: "因果掩码开", en: "Causal mask on" })}
        </button>
        <button className={`chip ${!causal ? "on" : ""}`} aria-pressed={!causal} onClick={() => setMask(false)}>
          {pick({ zh: "关掉：允许看未来", en: "Off: allow future tokens" })}
        </button>
        <span className="note">
          {pick(causal
            ? { zh: "第一行只能看自己，未来权重为 0。", en: "In the first row: only itself is visible; future weights are 0." }
            : { zh: "掩码关闭：第一行也能看见右侧 token。这不符合下一词训练的规则。", en: "Mask off: even the first row can see later tokens. This breaks the next-token training rule." })}
        </span>
      </div>
      <svg className="loom" viewBox={`0 0 ${Math.max(320, tokens.length * 72)} 200`} aria-label={pick({ zh: "注意力织线", en: "Attention threads" })}>
        <defs>
          <filter id="loom-glow" filterUnits="userSpaceOnUse" x="0" y="0" width={Math.max(320, tokens.length * 72)} height="200">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {tokens.map((t, i) => (
          <g key={`q-${t}-${i}`}>
            <rect
              x={i * 72 + 8}
              y={16}
              width={56}
              height={28}
              rx="6"
              fill={i === safeQi ? "#1a1824" : "#eef0f5"}
              stroke="#1a1824"
              onClick={() => selectQ(i)}
              style={{ cursor: "pointer" }}
            />
            <text
              x={i * 72 + 36}
              y={35}
              textAnchor="middle"
              fill={i === safeQi ? "#f0b07a" : "#1a1824"}
              fontSize="12"
            >
              {t}
            </text>
          </g>
        ))}
        {tokens.map((_, j) => {
          const w = weights[safeQi]![j]!;
          if (w === 0) return null;
          const x1 = safeQi * 72 + 36;
          const x2 = j * 72 + 36;
          const c = (x1 + x2) / 2;
          const strongest = w >= Math.max(...(weights[safeQi] ?? [])) - 1e-9;
          return (
            <path
              key={`${safeQi}-${j}`}
              className={`loom-thread loom-draw${strongest ? " loom-strong" : ""}`}
              pathLength={1}
              d={`M ${x1} 44 C ${c} ${80 + (1 - w) * 40}, ${c} ${80 + (1 - w) * 40}, ${x2} 148`}
              fill="none"
              stroke="#e07a3d"
              strokeWidth={0.6 + w * 8}
              opacity={0.25 + w * 0.75}
              filter={strongest ? "url(#loom-glow)" : undefined}
              style={{ animationDelay: `${j * 70}ms` }}
            />
          );
        })}
        {tokens.map((t, i) => (
          <g key={`k-${t}-${i}`}>
            <rect x={i * 72 + 8} y={148} width={56} height="28" rx="6" fill="#eef0f5" stroke="#1a1824" />
            <text x={i * 72 + 36} y={167} textAnchor="middle" fontSize="12">
              {t}
            </text>
          </g>
        ))}
      </svg>
      <div className="token-row" style={{ margin: "8px 0" }}>
        {tokens.map((t, i) => (
          <button key={`${t}-${i}`} className={`token ${i === safeQi ? "sel" : ""}`} onClick={() => selectQ(i)}>
            {pick({ zh: `看「${t}」`, en: `Watch “${t}”` })}
          </button>
        ))}
      </div>
      <p className="note">
        {pick({
          zh: "上头是 query（谁在看），下头是 key。线越粗，这一头从那里借得越多；权重为 0 就没有连线。矩阵是未训练的演示权重实时计算的第 0 头 softmax，数值不代表词语的真实语义关系。",
          en: "Top = queries (who is looking); bottom = keys. Thicker thread = more borrowed; zero weight means no thread. Head 0’s softmax is computed live using untrained demonstration weights, not learned semantic relationships.",
        })}
      </p>
      <Matrix
        data={weights}
        rowLabels={tokens}
        colLabels={tokens}
        asProb
        reveal
        crosshair={{ row: safeQi }}
      />
    </div>
  );
}
