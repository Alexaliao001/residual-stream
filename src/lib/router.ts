import { hasPro, isFreeChapter } from "./product";
import type { Route } from "../types";

let intendedLayer: string | null = null;
const listeners = new Set<(route: Route) => void>();

export function rememberLayer(id: string): void {
  intendedLayer = id;
}

export function takeIntendedLayer(): string {
  const id = intendedLayer ?? "loom";
  intendedLayer = null;
  return id;
}

export function subscribe(fn: (route: Route) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function emit(route: Route): void {
  for (const fn of listeners) fn(route);
}

export function parseHash(): Route {
  const h = (location.hash.replace(/^#/, "") || "/").replace(/\/+$/, "") || "/";
  if (h === "/" || h === "") return { name: "home" };
  if (h === "/glossary") return { name: "glossary" };
  if (h === "/exam") return { name: "exam" };
  if (h === "/paywall") return { name: "paywall" };
  if (h === "/onboarding") return { name: "onboarding" };
  if (h === "/settings") return { name: "settings" };
  if (h === "/privacy") return { name: "privacy" };
  if (h === "/terms") return { name: "terms" };
  const m = h.match(/^\/chapter\/([a-z0-9-]+)$/);
  if (m) return { name: "chapter", id: m[1]! };
  return { name: "home" };
}

export function toHash(route: Route): string {
  if (route.name === "home") return "#/";
  if (route.name === "glossary") return "#/glossary";
  if (route.name === "exam") return "#/exam";
  if (route.name === "paywall") return "#/paywall";
  if (route.name === "onboarding") return "#/onboarding";
  if (route.name === "settings") return "#/settings";
  if (route.name === "privacy") return "#/privacy";
  if (route.name === "terms") return "#/terms";
  return `#/chapter/${route.id}`;
}

export function go(route: Route): void {
  const hash = toHash(route);
  if (location.hash !== hash) location.hash = hash;
  emit(route);
}

export function openLayer(id: string): void {
  if (!isFreeChapter(id) && !hasPro()) {
    rememberLayer(id);
    go({ name: "paywall" });
  } else {
    go({ name: "chapter", id });
  }
}

export function openExam(): void {
  if (!hasPro()) {
    rememberLayer("exam");
    go({ name: "paywall" });
  } else {
    go({ name: "exam" });
  }
}

export function continueAfterUnlock(): void {
  const dest = takeIntendedLayer();
  if (dest === "exam") go({ name: "exam" });
  else go({ name: "chapter", id: dest });
}
