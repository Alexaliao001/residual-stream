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
    change: { zh: "广泛的语言、知识与任务能力", en: "Broad language, knowledge, and task capabilities" },
  },
  {
    id: "sft",
    title: { zh: "SFT", en: "SFT" },
    goal: {
      zh: "见到指令，续写出「助手该回答的样子」",
      en: "Given an instruction, continue with “what an assistant answer looks like”",
    },
    data: { zh: "人工或合成的指令-回答对", en: "Human or synthetic instruction-answer pairs" },
    change: { zh: "指令行为、输出格式及示范任务能力", en: "Instruction behavior, output format, and demonstrated task skills" },
  },
  {
    id: "rl",
    title: { zh: "偏好 / 奖励", en: "Preference / reward" },
    goal: {
      zh: "优化偏好，或提高可验证任务结果的奖励",
      en: "Optimize preferences or rewards for verifiable task outcomes",
    },
    data: { zh: "偏好对、奖励模型，或代码测试等结果验证器", en: "Preference pairs, reward models, or outcome verifiers such as code tests" },
    change: { zh: "表达和安全偏好，也可改善推理与问题求解", en: "Expression and safety preferences, and potentially reasoning and problem-solving" },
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
                zh: "DPO 用偏好对调整相对概率；RL 优化奖励，奖励可以来自偏好模型或可验证结果。两者并非同一条损失公式。",
                en: "DPO uses preference pairs to adjust relative probabilities; RL optimizes rewards from preference models or verifiable outcomes. These are not identical loss formulas.",
              })}
        </p>
      </div>
    </div>
  );
}
