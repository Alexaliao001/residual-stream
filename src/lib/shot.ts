import { emptyProgress } from "./progress";
import { isPreviewBuild } from "./product";
import type { ProgressState, Route } from "../types";

export const SHOTS = ["onboarding", "home", "predict", "paywall", "loom", "block", "modern"] as const;
export type ShotId = (typeof SHOTS)[number];

export function readShot(): ShotId | null {
  if (!isPreviewBuild()) return null;
  try {
    const v = new URLSearchParams(location.search).get("shot");
    if (v && (SHOTS as readonly string[]).includes(v)) return v as ShotId;
  } catch {
    /* ignore */
  }
  return null;
}

export function isShotMode(): boolean {
  if (!isPreviewBuild()) return false;
  try {
    return document.documentElement.classList.contains("shot");
  } catch {
    return false;
  }
}

export function bootShot(): ShotId | null {
  const shot = readShot();
  if (!shot) return null;
  document.documentElement.classList.add("shot");
  document.documentElement.dataset.shot = shot;
  return shot;
}

function lit(...ids: string[]): ProgressState["chapters"] {
  const chapters: ProgressState["chapters"] = {};
  for (const id of ids) chapters[id] = { stepsDone: 6, stepsTotal: 6, completed: true };
  return chapters;
}

export function shotProgress(shot: ShotId): ProgressState {
  if (shot === "onboarding") return emptyProgress();
  const base: ProgressState = {
    version: 3,
    identity: "engineer",
    streak: 3,
    shareSeen: {},
    lastChapterId: "predict",
    lastOpenISO: new Date().toISOString(),
    chapters: {},
  };
  if (shot === "home") return { ...base, chapters: lit("predict") };
  if (shot === "predict") return { ...base, lastChapterId: "predict" };
  if (shot === "paywall") {
    return { ...base, lastChapterId: "loom", chapters: lit("predict", "token", "embed", "loom") };
  }
  if (shot === "block" || shot === "modern") return { ...base, lastChapterId: shot };
  return { ...base, lastChapterId: "loom", chapters: lit("predict", "token", "embed") };
}

export function shotRoute(shot: ShotId): Route {
  if (shot === "onboarding") return { name: "onboarding" };
  if (shot === "home") return { name: "home" };
  if (shot === "predict") return { name: "chapter", id: "predict" };
  if (shot === "paywall") return { name: "paywall" };
  if (shot === "block" || shot === "modern") return { name: "chapter", id: shot };
  return { name: "chapter", id: "loom" };
}
