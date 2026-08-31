import { useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import type { LabProps } from "../lib/lesson";
import type { Bi } from "../types";

const PHASES: { id: string; title: Bi; goal: Bi; data: Bi; change: Bi }[] = [
  {
    id: "pt",
    title: { zh: "预训练", en: "Pretrain" },
    goal: {
      zh: "P(下一词 | 前文) 在网页、书、代码上尽量准",
      en: "Make P(next | context) as accurate as possible on web, books, code",
    },
    data: { zh: "万亿 token 的原始文本", en: "Trillions of tokens of raw text" },
    change: { zh: "几乎全部知识和文风", en: "Nearly all knowledge and style" },
  },
  {
    id: "sft",
    title: { zh: "SFT", en: "SFT" },
    goal: {
      zh: "见到指令，续写出「助手该回答的样子」",
      en: "Given an instruction, continue with “what an assistant answer looks like”",
    },
    data: { zh: "人工或合成的指令-回答对", en: "Human or synthetic instruction-answer pairs" },
    change: { zh: "交互格式、拒答风格的雏形", en: "Interaction format, refusal style — the first shape" },
  },
  {
    id: "rl",
    title: { zh: "对齐", en: "Align" },
    goal: {
      zh: "同一提示下，好回答分数高于坏回答",
      en: "Under the same prompt, good answers score above bad ones",
    },
    data: { zh: "偏好对、奖励模型、或 DPO 对", en: "Preference pairs, reward models, or DPO pairs" },
    change: { zh: "口气、安全边界、讨好/诚实的权衡", en: "Tone, safety boundaries, the helpful/honest trade-off" },
  },
];

export function TrainLab({ onEvent }: LabProps) {
  useLang();
  const [i, setI] = useState(0);
  const p = PHASES[i]!;
  return (
    <div>
      <div className="timeline">
        {PHASES.map((ph, idx) => (
          <button
            key={ph.id}
            className={`step ${idx === i ? "on" : ""}`}
            onClick={() => {
              feedback.select();
              setI(idx);
              onEvent?.({ type: "phase-viewed", id: ph.id });
            }}
          >
            <b>0{idx + 1}</b>
            <span>
              <strong>{pick(ph.title)}</strong>
              <div className="note">{pick(ph.goal)}</div>
            </span>
          </button>
        ))}
      </div>
      <div className="panel" style={{ marginTop: 12, boxShadow: "none" }}>
        <h3>{pick(p.title)}</h3>
        <p>
          {pick({ zh: "数据：", en: "Data: " })}
          {pick(p.data)}
        </p>
        <p>
          {pick({ zh: "真正被改写的：", en: "What actually changes: " })}
          {pick(p.change)}
        </p>
        <p className="formula">
          {i < 2
            ? pick({
                zh: "loss = −Σ log P(正确 token | 左边的 token)   有因果掩码的 teacher forcing",
                en: "loss = −Σ log P(correct token | tokens to the left)   teacher forcing with causal mask",
              })
            : pick({
                zh: "偏好：让好回答的相对对数概率上升（RLHF / DPO），不再只拟合「语料里出现过」",
                en: "Preference: raise good answers’ relative log-probability (RLHF / DPO) — no longer just fitting “seen in the corpus”",
              })}
        </p>
      </div>
    </div>
  );
}
