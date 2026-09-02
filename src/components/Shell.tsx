import { useEffect, useRef, useState, type ReactNode } from "react";
import { CHAPTERS } from "../data/curriculum";
import { feedback } from "../lib/feedback";
import { getLang, pick, setLang, useLang } from "../lib/i18n";
import { isNativeApp } from "../lib/native";
import { useRevealScope } from "../lib/reveal";
import {
  IDENTITIES,
  hasPro,
  isFreeChapter,
  isLocalHost,
  isStorePreview,
  setStorePreview,
} from "../lib/product";
import { completedCount } from "../lib/progress";
import { go, openExam } from "../lib/router";
import { MusicToggle } from "./MusicToggle";
import type { Identity, ProgressState, Route } from "../types";

export function Shell({
  route,
  progress,
  onOpen,
  onIdentity,
  children,
}: {
  route: Route;
  progress: ProgressState;
  onOpen: (id: string) => void;
  onIdentity: (id: Identity) => void;
  children: ReactNode;
}) {
  useLang();
  const lang = getLang();
  const done = completedCount(progress);
  const pct = Math.round((done / CHAPTERS.length) * 100);
  const pro = hasPro();
  const preview = isStorePreview();
  const [navOpen, setNavOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  useRevealScope(mainRef);
  const [narrow, setNarrow] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 960px)").matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 960px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    setNavOpen(false);
  }, [route]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [navOpen]);

  return (
    <div className="shell">
      <header className="topbar">
        {progress.identity ? (
          <button
            type="button"
            className="topbar-menu"
            aria-expanded={navOpen}
            aria-controls="app-nav"
            onClick={() => {
              feedback.tap();
              setNavOpen(true);
            }}
          >
            {pick({ zh: "目录", en: "Menu" })}
          </button>
        ) : (
          <span className="topbar-slot" aria-hidden />
        )}
        <a
          className="topbar-brand"
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            go({ name: "home" });
          }}
        >
          {pick({ zh: "残差流", en: "Residual Stream" })}
        </a>
        <span className="topbar-prog">
          {done}/{CHAPTERS.length}
        </span>
      </header>
      <button
        type="button"
        className={navOpen ? "scrim on" : "scrim"}
        aria-label={pick({ zh: "关掉目录", en: "Close menu" })}
        aria-hidden={!navOpen}
        tabIndex={navOpen ? 0 : -1}
        onClick={() => setNavOpen(false)}
      />
      <aside
        id="app-nav"
        className={navOpen ? "sidebar open" : "sidebar"}
        inert={narrow && !navOpen ? true : undefined}
      >
        <button type="button" className="sidebar-close" onClick={() => setNavOpen(false)}>
          {pick({ zh: "收起", en: "Close" })}
        </button>
        <a
          className="brand"
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            go({ name: "home" });
          }}
        >
          <span className="brand-mark" aria-hidden />
          <span>
            <span className="brand-kicker">Residual</span>
            <span className="brand-title">{pick({ zh: "残差流", en: "Residual Stream" })}</span>
          </span>
        </a>
        <div className="mastery">
          <div className="mastery-row">
            <span>{pick({ zh: "点亮", en: "Lit" })}</span>
            <span>
              {done}/{CHAPTERS.length}
            </span>
          </div>
          <div className="bar" aria-hidden>
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>
        {progress.identity && (
          <nav className="nav" aria-label={pick({ zh: "课程", en: "Course" })}>
            {CHAPTERS.map((c, i) => {
              const active = route.name === "chapter" && route.id === c.id;
              const ok = progress.chapters[c.id]?.completed;
              const locked = !isFreeChapter(c.id) && !pro;
              const cls = [active ? "active" : "", ok ? "lit" : "", locked ? "locked" : ""]
                .filter(Boolean)
                .join(" ");
              return (
                <a
                  key={c.id}
                  href={`#/chapter/${c.id}`}
                  className={cls || undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpen(c.id);
                  }}
                >
                  <span className="node" aria-hidden />
                  <span className="idx">{String(c.index).padStart(2, "0")}</span>
                  <span className="nav-title">{pick(c.title)}</span>
                  {locked && <span className="lock-tag">{pick({ zh: "锁", en: "locked" })}</span>}
                  {i < CHAPTERS.length - 1 && <span className="wire" aria-hidden />}
                </a>
              );
            })}
          </nav>
        )}
        {progress.identity && (
          <div className="side-links">
            <a
              href="#/glossary"
              className={route.name === "glossary" ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                go({ name: "glossary" });
              }}
            >
              {pick({ zh: "零件名", en: "Parts" })}
            </a>
            <a
              href="#/exam"
              className={route.name === "exam" ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                openExam();
              }}
            >
              {pick({ zh: "毕业考", en: "Final" })}
            </a>
            <a
              href="#/settings"
              className={route.name === "settings" ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                go({ name: "settings" });
              }}
            >
              {pick({ zh: "设置", en: "Settings" })}
            </a>
          </div>
        )}
        {progress.identity && (
          <div className="id-switch" aria-label={pick({ zh: "身份", en: "Identity" })}>
            {IDENTITIES.map((p) => (
              <button
                key={p.id}
                className={progress.identity === p.id ? "on" : undefined}
                onClick={() => {
                  feedback.tap();
                  onIdentity(p.id);
                }}
              >
                {pick(p.label)}
              </button>
            ))}
          </div>
        )}
        <div className="lang-switch" role="group" aria-label={pick({ zh: "语言", en: "Language" })}>
          <button
            type="button"
            className={lang === "zh" ? "on" : undefined}
            aria-pressed={lang === "zh"}
            onClick={() => {
              feedback.tap();
              setLang("zh");
            }}
          >
            中文
          </button>
          <button
            type="button"
            className={lang === "en" ? "on" : undefined}
            aria-pressed={lang === "en"}
            onClick={() => {
              feedback.tap();
              setLang("en");
            }}
          >
            EN
          </button>
        </div>
        <MusicToggle />
        {isLocalHost() && !isNativeApp() && (
          <button
            className="side-preview"
            onClick={() => {
              setStorePreview(!preview);
              location.reload();
            }}
          >
            {preview
              ? pick({ zh: "商店预览开 · 点此全开", en: "Store preview on · tap to unlock all" })
              : pick({ zh: "本机全开 · 点此预览付费墙", en: "Locally unlocked · tap to preview paywall" })}
          </button>
        )}
      </aside>
      <main className="main" ref={mainRef}>{children}</main>
    </div>
  );
}
