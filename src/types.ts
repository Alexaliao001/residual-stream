/** Bilingual string: Chinese + English. */
export type Bi = { zh: string; en: string };

export type Identity = "engineer" | "student" | "switcher";

export type LabId =
  | "predict"
  | "token"
  | "embed"
  | "loom"
  | "qkv"
  | "softmax"
  | "mask"
  | "heads"
  | "rope"
  | "block"
  | "generate"
  | "train"
  | "modern"
  | "exam";

export type MapSlot =
  | "tokens"
  | "embed"
  | "attn"
  | "ffn"
  | "norm"
  | "block"
  | "unembed"
  | "sample"
  | "train"
  | "modern";

export type Question = {
  id: string;
  prompt: Bi;
  choices: Bi[];
  answer: number;
  why: Bi;
};

export type Chapter = {
  id: string;
  index: number;
  title: Bi;
  kicker: Bi;
  durationMin: number;
  mapSlot: MapSlot;
  lab: LabId;
  objectives: Bi[];
  hook: Bi;
  essence: Bi[];
  model: Bi[];
  intuition: Bi;
  pitfall: Bi;
  transfer: Bi;
  quiz: Question[];
};

export type ChapterProgress = {
  stepsDone: number;
  stepsTotal: number;
  completed: boolean;
};

export type ProgressState = {
  version: 3;
  chapters: Record<string, ChapterProgress>;
  identity: Identity | null;
  lastChapterId?: string;
  lastOpenISO?: string;
  streak: number;
  shareSeen: Record<string, boolean>;
  examFirstAttempt?: { correct: number; total: number; at: string };
};

export type Route =
  | { name: "home" }
  | { name: "chapter"; id: string }
  | { name: "glossary" }
  | { name: "exam" }
  | { name: "paywall" }
  | { name: "onboarding" }
  | { name: "settings" }
  | { name: "privacy" }
  | { name: "terms" };
