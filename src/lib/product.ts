import type { Bi, Identity } from "../types";
import { isNativeApp } from "./native";

export type { Identity };
export const IDENTITIES: {
  id: Identity;
  label: Bi;
  pitch: Bi;
  cta: Bi;
  echo: Bi;
}[] = [
  {
    id: "engineer",
    label: { zh: "工程师", en: "Engineer" },
    pitch: {
      zh: "调得动 API，白板上一问注意力就飘。",
      en: "You can wrangle APIs, but attention questions on a whiteboard make you drift.",
    },
    cta: { zh: "拧开第一层", en: "Open the first layer" },
    echo: { zh: "工程师不背定义，动手拧。", en: "Engineers don’t memorize definitions — they twist things open." },
  },
  {
    id: "student",
    label: { zh: "学生", en: "Student" },
    pitch: {
      zh: "公式会抄，仍然说不清 √dₖ 为什么要除。",
      en: "You can copy the formula, but still can’t say why we divide by √dₖ.",
    },
    cta: { zh: "从第一层开始", en: "Start at layer one" },
    echo: { zh: "先做出现象，再写进作业。", en: "Produce the phenomenon first, then write it into the homework." },
  },
  {
    id: "switcher",
    label: { zh: "转行", en: "Switcher" },
    pitch: {
      zh: "模型卡上的名词还没变成零件。",
      en: "The nouns on model cards haven’t become parts in your hands yet.",
    },
    cta: { zh: "开始认零件", en: "Start naming the parts" },
    echo: { zh: "先拧开能看见的那一层。", en: "First, open the layer you can see." },
  },
];

/** The first four layers include a complete attention experiment. */
export const FREE_CHAPTERS = ["predict", "token", "embed", "loom"] as const;

export const APP_STORE_URL = "https://apps.apple.com/app/id6807924553";
export const APP_WEB_URL = "https://alexaliao001.github.io/residual-stream/";
export const APP_STORE_RELEASED = false;

export function isFreeChapter(id: string): boolean {
  return (FREE_CHAPTERS as readonly string[]).includes(id);
}

const ENT_KEY = "residual-stream-lab/entitlement";
const PREVIEW_KEY = "residual-stream-lab/store-preview";

const entitlementListeners = new Set<() => void>();

export function subscribeEntitlement(fn: () => void): () => void {
  entitlementListeners.add(fn);
  return () => {
    entitlementListeners.delete(fn);
  };
}

function notifyEntitlement(): void {
  for (const fn of entitlementListeners) fn();
}

export function hasPro(): boolean {
  try {
    if (isPreviewBuild()) {
      const shot = document.documentElement.dataset.shot;
      if (shot === "paywall") return false;
      if (["loom", "block", "modern"].includes(shot ?? "")) return true;
      if (localStorage.getItem(PREVIEW_KEY) === "1") return false;
    }
    if (isNativeApp()) return localStorage.getItem(ENT_KEY) === "pro";
    return isLocalTestApp();
  } catch {
    /* private mode */
  }
  return false;
}

export function unlockPro(): void {
  setProEntitlement(true);
}

/** Call with false only after a successful, verified StoreKit check. */
export function setProEntitlement(owned: boolean): void {
  if (owned) {
    localStorage.setItem(ENT_KEY, "pro");
    localStorage.removeItem(PREVIEW_KEY);
  } else {
    localStorage.removeItem(ENT_KEY);
  }
  notifyEntitlement();
}

export function setStorePreview(on: boolean): void {
  if (!isPreviewBuild()) return;
  if (on) localStorage.setItem(PREVIEW_KEY, "1");
  else localStorage.removeItem(PREVIEW_KEY);
  notifyEntitlement();
}

export function isStorePreview(): boolean {
  if (!isPreviewBuild()) return false;
  try {
    return localStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/** `?store-preview=1` pretends the App Store has not unlocked yet. */
export function bootEntitlementFromUrl(): void {
  if (!isPreviewBuild()) return;
  try {
    const q = new URLSearchParams(location.search);
    if (q.get("store-preview") === "1") setStorePreview(true);
    if (q.get("store-preview") === "0") setStorePreview(false);
  } catch {
    /* ignore */
  }
}

export function isLocalHost(): boolean {
  try {
    const h = location.hostname;
    return h === "localhost" || h === "127.0.0.1";
  } catch {
    return false;
  }
}

export function isPreviewBuild(): boolean {
  try {
    return import.meta.env.DEV || import.meta.env.MODE === "screenshots";
  } catch {
    return false;
  }
}

export function isLocalTestApp(): boolean {
  try {
    return import.meta.env.DEV && isLocalHost() && !isNativeApp();
  } catch {
    return false;
  }
}

export type PurchaseSurface = "native" | "local" | "store-link";

export function purchaseSurface(): PurchaseSurface {
  if (isNativeApp()) return "native";
  if (isLocalTestApp()) return "local";
  return "store-link";
}

export function identityCopy(id: Identity | null | undefined) {
  return IDENTITIES.find((x) => x.id === id) ?? IDENTITIES[0]!;
}

export function dayKey(iso?: string): string {
  return (iso ?? new Date().toISOString()).slice(0, 10);
}

export function nextStreak(lastOpenISO: string | undefined, prev: number): number {
  const today = dayKey();
  const last = lastOpenISO ? dayKey(lastOpenISO) : "";
  if (!last) return 1;
  if (last === today) return Math.max(prev, 1);
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (last === dayKey(y.toISOString())) return prev + 1;
  return 1;
}
