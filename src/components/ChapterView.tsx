import { useEffect, useRef, useState } from "react";
import { burstAt } from "./BurstLayer";
import { LESSONS } from "../data/lessons";
import { REFERENCES } from "../data/references";
import { nextChapter, prevChapter } from "../data/curriculum";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import { useLesson } from "../lib/lesson";
import { hasPro, isFreeChapter } from "../lib/product";
import { go } from "../lib/router";
import { onSpotlight } from "../lib/spotlight";
import type { Chapter, ProgressState } from "../types";
import { LabHost } from "./LabHost";
import { LessonRail } from "./LessonRail";

export function ChapterView(props: {
  chapter: Chapter;
  progress: ProgressState;
  onFinish: (chapterId: string, total: number) => void;
  onShare: (chapterId: string) => void;
  onOpen: (id: string) => void;
  onProgress: (chapterId: string, done: number, total: number) => void;
}) {
  return <ChapterLesson key={props.chapter.id} {...props} />;
}

function ChapterLesson({
  chapter,
  progress,
  onFinish,
  onShare,
  onOpen,
  onProgress,
}: {
  chapter: Chapter;
  progress: ProgressState;
  onFinish: (chapterId: string, total: number) => void;
  onShare: (chapterId: string) => void;
  onOpen: (id: string) => void;
  onProgress: (chapterId: string, done: number, total: number) => void;
}) {
  useLang();
  const steps = LESSONS[chapter.id] ?? [];
  const saved = progress.chapters[chapter.id];
  const startAt = saved?.completed ? steps.length : Math.min(saved?.stepsDone ?? 0, steps.length);
  const wasDone = useRef(Boolean(saved?.completed));
  const lesson = useLesson(
    steps,
    () => {
      if (!wasDone.current) {
        feedback.celebrate();
        burstAt(benchRef.current, 34);
      }
      onFinish(chapter.id, steps.length);
    },
    startAt,
  );
  const prev = prevChapter(chapter.id);
  const next = nextChapter(chapter.id);
  const mastered = saved?.completed;
  const waiting = lesson.step?.kind === "do" && !lesson.met;
  const nextLocked = Boolean(next && !isFreeChapter(next.id) && !hasPro());
  const benchRef = useRef<HTMLElement>(null);
  const [spotHit, setSpotHit] = useState(false);

  useEffect(() => {
    return onSpotlight(() => {
      const el = benchRef.current;
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setSpotHit(true);
      window.setTimeout(() => setSpotHit(false), 1000);
    });
  }, []);

  useEffect(() => {
    if (!lesson.finished) onProgress(chapter.id, lesson.idx, lesson.total);
  }, [chapter.id, lesson.finished, lesson.idx, lesson.total, onProgress]);

  useEffect(() => {
    if (lesson.finished) wasDone.current = true;
  }, [lesson.finished]);

  useEffect(() => {
    if (lesson.met && lesson.step?.kind === "do") {
      feedback.success();
      burstAt(benchRef.current, 18);
    }
  }, [lesson.met, lesson.step]);

  return (
    <div className="lesson">
      <header className="chapter-head">
        <div className="kicker">
          {String(chapter.index).padStart(2, "0")} · {pick(chapter.kicker)}
          <span className="head-meta">
            {chapter.durationMin} {pick({ zh: "分钟", en: "min" })}
            {mastered ? pick({ zh: " · 已完成", en: " · completed" }) : ""}
          </span>
        </div>
        <h1>{pick(chapter.title)}</h1>
        <p className="hook">{pick(chapter.hook)}</p>
      </header>

      <LessonRail lesson={lesson} />

      {lesson.finished && (
        <section className="banner">
          <p>
            <strong>{pick({ zh: "这一课完成了。", en: "This lesson is complete." })}</strong>
            {pick({ zh: "讲义折在下面，随时翻。", en: "The lecture notes fold below — flip them anytime." })}
          </p>
          <div className="cta-row">
            {next ? (
              <button className="btn gold" onClick={() => onOpen(next.id)}>
                {nextLocked
                  ? pick({ zh: `门口：${pick(next.title)}`, en: `Door: ${pick(next.title)}` })
                  : `${pick(next.title)} →`}
              </button>
            ) : (
              <button className="btn gold" onClick={() => onOpen("exam")}>
                {pick({ zh: "综合练习 →", en: "Practice quiz →" })}
              </button>
            )}
            <button className="btn ghost light" onClick={() => { feedback.tap(); lesson.restart(); }}>
              {pick({ zh: "再走一遍", en: "Walk it again" })}
            </button>
            <button className="btn ghost light" onClick={() => onShare(chapter.id)}>
              {pick({ zh: "分享这一课", en: "Share this lesson" })}
            </button>
          </div>
        </section>
      )}

      <section ref={benchRef} className={`panel lab-panel${waiting ? " lab-live" : ""}${spotHit ? " cue-hit" : ""}`}>
        <div className="lab-label">
          {pick({ zh: "台面", en: "Bench" })}
          {waiting && <span>{pick({ zh: "照着上面做", en: "follow the task above" })}</span>}
        </div>
        <LabHost id={chapter.lab} onEvent={lesson.onLabEvent} />
      </section>

      <details className="notes">
        <summary>
          {pick({ zh: "讲义 · 本质 / 模型 / 直觉 / 误区", en: "Notes · essence / model / intuition / pitfall" })}
        </summary>
        <div className="notes-grid">
          <section className="panel">
            <h3>{pick({ zh: "本质", en: "Essence" })}</h3>
            <ul className="essence">
              {chapter.essence.map((e, i) => (
                <li key={i}>{pick(e)}</li>
              ))}
            </ul>
          </section>
          <section className="panel">
            <h3>{pick({ zh: "模型", en: "Model" })}</h3>
            <ul className="essence">
              {chapter.model.map((e, i) => (
                <li key={i}>{pick(e)}</li>
              ))}
            </ul>
          </section>
          <section className="panel">
            <h3>{pick({ zh: "直觉", en: "Intuition" })}</h3>
            <p>{pick(chapter.intuition)}</p>
          </section>
          <section className="panel pitfall">
            <h3>{pick({ zh: "误区", en: "Pitfall" })}</h3>
            <p>{pick(chapter.pitfall)}</p>
            <p className="note">{pick(chapter.transfer)}</p>
          </section>
        </div>
        <section className="panel">
          <h3>{pick({ zh: "原始资料", en: "Sources" })}</h3>
          <ul className="essence">
            {(REFERENCES[chapter.id] ?? []).map((source) => (
              <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>
            ))}
          </ul>
        </section>
      </details>

      <div className="pager">
        {prev ? (
          <button className="btn ghost" onClick={() => onOpen(prev.id)}>
            ← {pick(prev.title)}
          </button>
        ) : (
          <button className="btn ghost" onClick={() => go({ name: "home" })}>
            ← {pick({ zh: "架构图", en: "The map" })}
          </button>
        )}
        {next ? (
          <button className="btn ghost" onClick={() => onOpen(next.id)}>
            {nextLocked
              ? pick({ zh: `门口：${pick(next.title)}`, en: `Door: ${pick(next.title)}` })
              : `${pick(next.title)} →`}
          </button>
        ) : (
          <button className="btn ghost" onClick={() => onOpen("exam")}>
            {pick({ zh: "综合练习 →", en: "Practice quiz →" })}
          </button>
        )}
      </div>
    </div>
  );
}
