import { useEffect, useState } from "react";
import type { Bi } from "../types";

export type Lang = "zh" | "en";
export type { Bi };

const KEY = "residual-stream-lab/lang";
const listeners = new Set<() => void>();

function detect(): Lang {
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "zh" || q === "en") return q;
    const saved = localStorage.getItem(KEY);
    if (saved === "zh" || saved === "en") return saved;
    return navigator.language?.toLowerCase().startsWith("zh") ? "zh" : "en";
  } catch {
    return "zh";
  }
}

let current: Lang = detect();

try {
  document.documentElement.lang = current === "zh" ? "zh-CN" : "en";
} catch {
  /* ignore */
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(KEY, lang);
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  } catch {
    /* private mode */
  }
  for (const fn of listeners) fn();
}

export function subscribeLang(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Re-render on language change, then read via t() / pick(). */
export function useLang(): Lang {
  const [, setTick] = useState(0);
  useEffect(() => subscribeLang(() => setTick((n) => n + 1)), []);
  return current;
}

/** Bilingual string → current language. */
export function pick(bi: Bi): string {
  return bi[current];
}

/** Inline bilingual literal. */
export function t(zh: string, en: string): string {
  return current === "zh" ? zh : en;
}
