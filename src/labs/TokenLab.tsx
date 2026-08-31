import { useMemo, useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";

const MERGES: [string, string][] = [
  ["e", "s"],
  ["es", "t"],
  ["l", "o"],
  ["lo", "w"],
  ["t", "est"],
  ["low", "est"],
  ["不", "开"],
  ["开", "心"],
];

function applyMerges(chars: string[], n: number): string[] {
  let tokens = chars.slice();
  for (const [a, b] of MERGES.slice(0, n)) {
    const next: string[] = [];
    for (let i = 0; i < tokens.length; i++) {
      if (i < tokens.length - 1 && tokens[i] === a && tokens[i + 1] === b) {
        next.push(a + b);
        i += 1;
      } else next.push(tokens[i]!);
    }
    tokens = next;
  }
  return tokens;
}

export function TokenLab({ onEvent }: LabProps) {
  useLang();
  const [text, setText] = useState("lowest 不开心");
  const [n, setN] = useState(4);
  const chars = useMemo(() => [...text.replace(/\s+/g, "·")], [text]);
  const tokens = applyMerges(chars, n);

  return (
    <div>
      <div className="lab-toolbar">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 24))}
          aria-label={pick({ zh: "样例文本", en: "Sample text" })}
        />
        <label className="range">
          {pick({ zh: "合并步数", en: "Merge steps" })} {n}
          <input
            type="range"
            min={0}
            max={MERGES.length}
            value={n}
            onChange={(e) => {
              const nv = Number(e.target.value);
              feedback.tap();
              setN(nv);
              onEvent?.({ type: "merges-set", n: nv });
            }}
          />
        </label>
      </div>
      <p className="note">
        {pick({
          zh: "起点是字符（空格写成 ·）。每一步合并词表里最常见的一对——BPE 的缩影。",
          en: "The starting point is characters (spaces written as ·). Each step merges the vocabulary’s most common pair — BPE in miniature.",
        })}
      </p>
      <div className="token-row" style={{ marginTop: 10 }}>
        {tokens.map((t, i) => (
          <span className="token sel" key={`${t}-${i}`}>
            {t}
          </span>
        ))}
      </div>
      <p className="note" style={{ marginTop: 10 }}>
        {pick({
          zh: `现在 ${tokens.length} 个 token。合并越多，常见组合越整块，罕见组合仍是零件。`,
          en: `Now ${tokens.length} tokens. More merges: common combos become chunks; rare ones stay parts.`,
        })}
      </p>
    </div>
  );
}
