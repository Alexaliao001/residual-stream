import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Ambient } from "./components/Ambient";
import { BurstLayer } from "./components/BurstLayer";
import { ChapterView } from "./components/ChapterView";
import { Exam } from "./components/Exam";
import { Glossary } from "./components/Glossary";
import { Home } from "./components/Home";
import { Onboarding } from "./components/Onboarding";
import { Paywall } from "./components/Paywall";
import { Privacy, Settings, Terms } from "./components/Settings";
import { ShareSheet } from "./components/ShareSheet";
import { Shell } from "./components/Shell";
import { CHAPTERS, chapterById } from "./data/curriculum";
import { hydrateEntitlement } from "./lib/iap";
import { hasPro, isFreeChapter, subscribeEntitlement } from "./lib/product";
import { emptyProgress, loadProgress, saveProgress, touchOpen } from "./lib/progress";
import { go, openExam, openLayer, parseHash, rememberLayer, subscribe } from "./lib/router";
import { isShotMode, readShot, shotProgress, shotRoute } from "./lib/shot";
import type { ProgressState, Route } from "./types";

export default function App() {
  const shot = readShot();
  const [route, setRoute] = useState<Route>(() => (shot ? shotRoute(shot) : parseHash()));
  const [progress, setProgress] = useState<ProgressState>(() =>
    shot ? shotProgress(shot) : touchOpen(loadProgress()),
  );
  const [shareId, setShareId] = useState<string | null>(null);
  const [, setEntTick] = useState(0);

  useEffect(() => subscribe(setRoute), []);

  useEffect(() => {
    if (shot) go(shotRoute(shot));
  }, [shot]);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (isShotMode()) return;
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    void hydrateEntitlement();
    return subscribeEntitlement(() => setEntTick((n) => n + 1));
  }, []);

  useEffect(() => {
    if (isShotMode()) return;
    if (route.name === "home" && !progress.identity && !progress.lastChapterId && !Object.keys(progress.chapters).length) {
      go({ name: "onboarding" });
    }
  }, [progress.identity, progress.lastChapterId, progress.chapters, route.name]);

  useEffect(() => {
    if (isShotMode()) return;
    if (route.name === "chapter" && !isFreeChapter(route.id) && !hasPro()) rememberLayer(route.id);
    if (route.name === "exam" && !hasPro()) rememberLayer("exam");
  }, [route]);

  function finishLesson(chapterId: string, total: number) {
    setProgress((p) => ({
      ...p,
      lastChapterId: chapterId,
      chapters: {
        ...p.chapters,
        [chapterId]: { stepsDone: total, stepsTotal: total, completed: true },
      },
    }));
  }

  function finishExam(correct: number, total: number) {
    setProgress((p) => ({
      ...p,
      examFirstAttempt: p.examFirstAttempt ?? { correct, total, at: new Date().toISOString() },
      chapters: {
        ...p.chapters,
        exam: { stepsDone: correct, stepsTotal: total, completed: correct === total },
      },
    }));
  }

  function startLearning(id: "loom" | "predict") {
    setProgress((p) => ({ ...p, lastChapterId: id }));
    go({ name: "chapter", id });
  }

  function enterLayer(id: string) {
    if (id === "exam") {
      openExam();
      return;
    }
    setProgress((p) => ({ ...p, lastChapterId: id }));
    openLayer(id);
  }

  const noteStep = useCallback((chapterId: string, done: number, total: number) => {
    setProgress((p) => {
      const prev = p.chapters[chapterId];
      if (prev?.completed) return p;
      if (prev?.stepsDone === done && prev.stepsTotal === total) return p;
      return {
        ...p,
        lastChapterId: chapterId,
        chapters: {
          ...p.chapters,
          [chapterId]: { stepsDone: done, stepsTotal: total, completed: false },
        },
      };
    });
  }, []);

  const pro = hasPro();
  let body: ReactNode = <Home progress={progress} onOpen={enterLayer} />;
  if (route.name === "onboarding") body = <Onboarding onStart={startLearning} />;
  if (route.name === "glossary") body = <Glossary />;
  if (route.name === "paywall") body = <Paywall />;
  if (route.name === "settings") {
    body = (
      <Settings
        onCleared={() => {
          setProgress(emptyProgress());
        }}
      />
    );
  }
  if (route.name === "privacy") body = <Privacy />;
  if (route.name === "terms") body = <Terms />;
  if (route.name === "exam") body = pro ? <Exam onPass={finishExam} firstAttempt={progress.examFirstAttempt} /> : <Paywall />;
  if (route.name === "chapter") {
    const ch = chapterById(route.id) ?? CHAPTERS[0]!;
    body =
      !isFreeChapter(ch.id) && !pro ? (
        <Paywall />
      ) : (
        <ChapterView
          chapter={ch}
          progress={progress}
          onFinish={finishLesson}
          onShare={setShareId}
          onOpen={enterLayer}
          onProgress={noteStep}
        />
      );
  }

  const shareCh = shareId ? CHAPTERS.find((c) => c.id === shareId) : undefined;

  return (
    <>
      <Ambient />
      <BurstLayer />
      <Shell route={route} progress={progress} onOpen={enterLayer}>
        {body}
        {shareCh && (
          <ShareSheet
            layer={String(shareCh.index).padStart(2, "0")}
            title={shareCh.title}
            onClose={() => {
              setShareId(null);
            }}
          />
        )}
      </Shell>
    </>
  );
}
