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

export function applyMerges(chars: string[], n: number): string[] {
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
  const chars = useMemo(() => [...text.replace(/ /g, "·")], [text]);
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
          zh: "起点是字符（每个空格写成 ·）。滑杆逐条应用一份手工合并规则，不会从当前输入统计词频，也不是实际模型的 tokenizer。",
          en: "Start from characters (each space is ·). The slider applies a hand-written merge list; it does not count pairs in your input and is not a real model tokenizer.",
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
          zh: `现在 ${tokens.length} 个 token。只合并规则中指定的相邻组合；结果取决于规则顺序。`,
          en: `Now ${tokens.length} tokens. Only pairs in the merge list are joined; rule order affects the result.`,
        })}
      </p>
    </div>
  );
}
