import { CHAPTERS } from "../data/curriculum";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import { identityCopy } from "../lib/product";
import { mastery, resumeChapter } from "../lib/progress";
import { go } from "../lib/router";
import type { ProgressState } from "../types";
import { ArchitectureMap } from "./ArchitectureMap";

export function Home({
  progress,
  onOpen,
}: {
  progress: ProgressState;
  onOpen: (id: string) => void;
}) {
  useLang();
  const m = mastery(progress);
  const resume = resumeChapter(progress);
  const firstOpen = CHAPTERS.find((c) => c.id === resume) ?? CHAPTERS[0]!;
  const done = CHAPTERS.filter((c) => progress.chapters[c.id]?.completed).length;
  const echo = pick(identityCopy(progress.identity).echo);
  const paused = resume && !progress.chapters[resume]?.completed && m > 0;
  const pausedCh = CHAPTERS.find((c) => c.id === resume);

  return (
    <div className="home">
      <header className="home-intro">
        <p className="kicker">Residual bus</p>
        <h1>{pick({ zh: "把模型拧开，铜线还在跳。", en: "Twist the model open. The copper still hums." })}</h1>
        <p className="lede">
          {echo} {pick({
            zh: "前三层免费、完整。第 4 层注意力是门口——那一层会把句子织成热力图。",
            en: "The first three layers are free and complete. Layer 4, attention, is the door — that one weaves a sentence into a heatmap.",
          })}
        </p>
        {paused && pausedCh && (
          <p className="resume">
            {pick({
              zh: `铜线停在「${pick(pausedCh.title)}」。未闭合的一层比徽章更痒。`,
              en: `The wire stops at “${pick(pausedCh.title)}”. An unclosed layer itches more than a badge.`,
            })}
          </p>
        )}
        <div className="cta-row">
          <button
            className="btn gold"
            onClick={() => {
              feedback.tap();
              onOpen(firstOpen.id);
            }}
          >
            {m > 0
              ? pick({ zh: `继续拧「${pick(firstOpen.title)}」`, en: `Keep going: “${pick(firstOpen.title)}”` })
              : pick(identityCopy(progress.identity).cta)}
          </button>
          <button className="btn ghost" onClick={() => go({ name: "glossary" })}>
            {pick({ zh: "零件名", en: "Parts list" })}
          </button>
        </div>
        {done > 0 && (
          <p className="home-meta">
            {done}/{CHAPTERS.length} {pick({ zh: "层已点亮", en: "layers lit" })}
            {progress.streak > 1
              ? pick({ zh: ` · 连续 ${progress.streak} 天碰到铜线`, en: ` · ${progress.streak}-day streak on the copper` })
              : ""}
          </p>
        )}
      </header>
      <section className="home-stage" aria-label={pick({ zh: "架构图", en: "Architecture map" })}>
        <div className="stage-caption">
          <span>{pick({ zh: "点方块进入", en: "Tap a block to enter" })}</span>
          <span>{pick({ zh: "铜线 = 残差流", en: "Copper = residual stream" })}</span>
        </div>
        <ArchitectureMap progress={progress} onOpen={onOpen} />
      </section>
    </div>
  );
}
