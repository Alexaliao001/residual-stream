import type { CSSProperties } from "react";
import { CHAPTERS } from "../data/curriculum";
import { useCountUp } from "../lib/countup";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import { FREE_CHAPTERS } from "../lib/product";
import { resumeChapter } from "../lib/progress";
import { go } from "../lib/router";
import type { ProgressState } from "../types";
import { ArchitectureMap } from "./ArchitectureMap";

/** data-reveal 交错索引：生成 { data-reveal, style: --i } */
const rv = (i: number): { "data-reveal": string; style: CSSProperties } => ({
  "data-reveal": "",
  style: { "--i": i } as CSSProperties,
});

export function Home({
  progress,
  onOpen,
}: {
  progress: ProgressState;
  onOpen: (id: string) => void;
}) {
  useLang();
  const started = Boolean(progress.lastChapterId || Object.keys(progress.chapters).length);
  const resume = started ? resumeChapter(progress) : "loom";
  const firstOpen = CHAPTERS.find((c) => c.id === resume) ?? CHAPTERS[0]!;
  const done = CHAPTERS.filter((c) => progress.chapters[c.id]?.completed).length;
  const paused = started && resume && !progress.chapters[resume]?.completed;
  const pausedCh = CHAPTERS.find((c) => c.id === resume);
  const litCount = useCountUp(done, 800);
  const streakCount = useCountUp(progress.streak, 800);

  return (
    <div className="home">
      <header className="home-intro">
        <p className="kicker" {...rv(0)}>{pick({ zh: "Transformer 交互课程", en: "Interactive Transformer lessons" })}</p>
        <h1 {...rv(1)}>{pick({ zh: "把大模型的原理，变成你能解释的过程。", en: "Understand the process behind an LLM." })}</h1>
        <p className="lede" {...rv(2)}>
          {pick({
            zh: `适合已用过大模型、懂一点代码的学习者。13 课预计约 2 小时，练习解释 attention、残差连接与逐词生成。前 ${FREE_CHAPTERS.length} 课免费，含注意力实验。`,
            en: `For learners who have used LLMs and know a little code. 13 lessons, about 2 hours, to practice explaining attention, residual connections, and token-by-token generation. The first ${FREE_CHAPTERS.length} lessons, including attention, are free.`,
          })}
        </p>
        {paused && pausedCh && (
          <p className="resume" {...rv(3)}>
            {pick({
              zh: `继续学习「${pick(pausedCh.title)}」，进度已保存在这台设备。`,
              en: `Resume “${pick(pausedCh.title)}”. Your progress is saved on this device.`,
            })}
          </p>
        )}
        <div className="cta-row" {...rv(4)}>
          <button
            className="btn gold"
            onClick={() => {
              feedback.tap();
              onOpen(firstOpen.id);
            }}
          >
            {started
              ? pick({ zh: `继续「${pick(firstOpen.title)}」`, en: `Continue: “${pick(firstOpen.title)}”` })
              : pick({ zh: "先试注意力实验 · 免费", en: "Try attention · free" })}
          </button>
          {!started && <button className="btn ghost" onClick={() => onOpen("predict")}>
            {pick({ zh: "从基础开始", en: "Start with the basics" })}
          </button>}
          <button className="btn ghost" onClick={() => go({ name: "glossary" })}>
            {pick({ zh: "术语表", en: "Glossary" })}
          </button>
        </div>
        {done > 0 && (
          <p className="home-meta" {...rv(5)}>
            <span className="stat-pop" key={`done-${done}`}>
              {litCount}/{CHAPTERS.length}
            </span>{" "}
            {pick({ zh: "课已完成", en: "lessons completed" })}
            {progress.streak > 1
              ? pick({
                  zh: ` · 连续学习 ${streakCount} 天`,
                  en: ` · ${streakCount}-day learning streak`,
                })
              : ""}
          </p>
        )}
      </header>
      <section className="home-stage" aria-label={pick({ zh: "架构图", en: "Architecture map" })} {...rv(6)}>
        <div className="stage-caption">
          <span>{pick({ zh: "点方块进入", en: "Tap a block to enter" })}</span>
          <span>{pick({ zh: "铜线 = 残差流", en: "Copper = residual stream" })}</span>
        </div>
        <ArchitectureMap progress={progress} onOpen={onOpen} />
      </section>
    </div>
  );
}
