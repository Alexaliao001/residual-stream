import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
import { go, openExam, openLayer, parseHash, subscribe } from "./lib/router";
import { isShotMode, readShot, shotProgress, shotRoute } from "./lib/shot";
import type { Identity, ProgressState, Route } from "./types";

const OPEN_WITHOUT_IDENTITY: Route["name"][] = ["onboarding", "privacy", "terms"];

export default function App() {
  const shot = readShot();
  const [route, setRoute] = useState<Route>(() => (shot ? shotRoute(shot) : parseHash()));
  const [progress, setProgress] = useState<ProgressState>(() =>
    shot ? shotProgress(shot) : touchOpen(loadProgress()),
  );
  const [shareId, setShareId] = useState<string | null>(null);
  const [, setEntTick] = useState(0);
  const identityRef = useRef(progress.identity);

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
    if (progress.identity) identityRef.current = progress.identity;
  }, [progress.identity]);

  useEffect(() => {
    void hydrateEntitlement();
    return subscribeEntitlement(() => setEntTick((n) => n + 1));
  }, []);

  useEffect(() => {
    if (isShotMode()) return;
    if (!identityRef.current && !OPEN_WITHOUT_IDENTITY.includes(route.name)) {
      go({ name: "onboarding" });
    }
  }, [progress.identity, route.name]);

  useEffect(() => {
    if (isShotMode()) return;
    if (progress.identity && route.name === "onboarding") {
      go({ name: "chapter", id: "predict" });
    }
  }, [progress.identity, route.name]);

  function finishLesson(chapterId: string, total: number) {
    setProgress((p) => ({
      ...p,
      lastChapterId: chapterId,
      chapters: {
        ...p.chapters,
        [chapterId]: { stepsDone: total, stepsTotal: total, completed: true },
      },
    }));
    setShareId(chapterId);
  }

  function finishExam(correct: number, total: number) {
    setProgress((p) => ({
      ...p,
      chapters: {
        ...p.chapters,
        exam: { stepsDone: correct, stepsTotal: total, completed: correct === total },
      },
    }));
  }

  function pickIdentity(id: Identity) {
    identityRef.current = id;
    setProgress((p) => ({ ...p, identity: id, lastChapterId: "predict" }));
  }

  function changeIdentity(id: Identity) {
    setProgress((p) => ({ ...p, identity: id }));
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
  if (route.name === "onboarding") body = <Onboarding onPick={pickIdentity} />;
  if (route.name === "glossary") body = <Glossary />;
  if (route.name === "paywall") body = <Paywall identity={progress.identity} />;
  if (route.name === "settings") {
    body = (
      <Settings
        onCleared={() => {
          identityRef.current = null;
          setProgress(emptyProgress());
        }}
      />
    );
  }
  if (route.name === "privacy") body = <Privacy />;
  if (route.name === "terms") body = <Terms />;
  if (route.name === "exam") body = pro ? <Exam onPass={finishExam} /> : <Paywall identity={progress.identity} />;
  if (route.name === "chapter") {
    const ch = chapterById(route.id) ?? CHAPTERS[0]!;
    body =
      !isFreeChapter(ch.id) && !pro ? (
        <Paywall identity={progress.identity} />
      ) : (
        <ChapterView
          chapter={ch}
          progress={progress}
          onFinish={finishLesson}
          onOpen={enterLayer}
          onProgress={noteStep}
        />
      );
  }

  const shareCh = shareId ? CHAPTERS.find((c) => c.id === shareId) : undefined;
  const showShare = Boolean(shareCh && shareId && !progress.shareSeen[shareId]);

  return (
    <>
      <Ambient />
      <BurstLayer />
      <Shell route={route} progress={progress} onOpen={enterLayer} onIdentity={changeIdentity}>
        {body}
        {showShare && shareCh && (
          <ShareSheet
            layer={String(shareCh.index).padStart(2, "0")}
            title={shareCh.title}
            identity={progress.identity}
            onClose={() => {
              setProgress((p) => ({
                ...p,
                shareSeen: { ...p.shareSeen, [shareCh.id]: true },
              }));
              setShareId(null);
            }}
          />
        )}
      </Shell>
    </>
  );
}
