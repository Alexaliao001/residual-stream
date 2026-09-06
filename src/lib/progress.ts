import type { ProgressState } from "../types";
import { CHAPTERS } from "../data/curriculum";
import { nextStreak } from "./product";

const KEY = "residual-stream-lab/v3";
const LEGACY = "residual-stream-lab/v2";

export function emptyProgress(): ProgressState {
  return {
    version: 3,
    chapters: {},
    identity: null,
    streak: 0,
    shareSeen: {},
  };
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState> & { version?: number };
    return {
      version: 3,
      chapters: parsed.chapters ?? {},
      identity: parsed.identity ?? null,
      lastChapterId: parsed.lastChapterId,
      lastOpenISO: parsed.lastOpenISO,
      streak: parsed.streak ?? 0,
      shareSeen: parsed.shareSeen ?? {},
      examFirstAttempt: parsed.examFirstAttempt,
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function clearLocalData(): void {
  localStorage.removeItem(KEY);
  localStorage.removeItem(LEGACY);
}

export function touchOpen(state: ProgressState): ProgressState {
  return {
    ...state,
    streak: nextStreak(state.lastOpenISO, state.streak),
    lastOpenISO: new Date().toISOString(),
  };
}

export function completedCount(state: ProgressState): number {
  return CHAPTERS.filter((c) => state.chapters[c.id]?.completed).length;
}

export function mastery(state: ProgressState): number {
  if (CHAPTERS.length === 0) return 0;
  return completedCount(state) / CHAPTERS.length;
}

export function resumeChapter(state: ProgressState): string | undefined {
  if (state.lastChapterId && !state.chapters[state.lastChapterId]?.completed) {
    return state.lastChapterId;
  }
  return CHAPTERS.find((c) => !state.chapters[c.id]?.completed)?.id;
}
