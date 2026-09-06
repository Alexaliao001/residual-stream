import { useCallback, useEffect, useRef, useState } from "react";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";

const KEY = "residual-stream-lab/music";
const VOL = 0.22;

function src(): string {
  const base = import.meta.env.BASE_URL;
  return `${base.endsWith("/") ? base : `${base}/`}audio/chill-out-theme.mp3`;
}

function fade(el: HTMLAudioElement, to: number, ms: number) {
  const from = el.volume;
  const t0 = performance.now();
  let frame = 0;
  const tick = (now: number) => {
    const u = Math.max(0, Math.min(1, (now - t0) / ms));
    el.volume = Math.max(0, Math.min(1, from + (to - from) * u));
    if (u < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

export function MusicToggle() {
  useLang();
  const audioRef = useRef<HTMLAudioElement>(null);
  const cancelFadeRef = useRef<(() => void) | null>(null);
  const playRequestRef = useRef(0);
  const [wanted, setWanted] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== "off";
    } catch {
      return true;
    }
  });
  const [playing, setPlaying] = useState(false);
  const wantedRef = useRef(wanted);

  const tryPlay = useCallback(async () => {
    const el = audioRef.current;
    if (!el || !wantedRef.current) return;
    const request = ++playRequestRef.current;
    try {
      if (el.paused) el.volume = 0;
      await el.play();
      if (!wantedRef.current) { el.pause(); return; }
      if (request !== playRequestRef.current) return;
      cancelFadeRef.current?.();
      cancelFadeRef.current = fade(el, VOL, 1200);
      setPlaying(true);
    } catch {
      if (request === playRequestRef.current) setPlaying(false);
    }
  }, []);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    wantedRef.current = wanted;
    cancelFadeRef.current?.();
    ++playRequestRef.current;
    if (!wanted) {
      cancelFadeRef.current = fade(el, 0, 350);
      const id = window.setTimeout(() => {
        el.pause();
        setPlaying(false);
      }, 360);
      return () => {
        window.clearTimeout(id);
        cancelFadeRef.current?.();
      };
    }
    void tryPlay();
    const kick = () => {
      if (el.paused) void tryPlay();
    };
    window.addEventListener("pointerdown", kick);
    return () => {
      window.removeEventListener("pointerdown", kick);
      ++playRequestRef.current;
      cancelFadeRef.current?.();
    };
  }, [wanted, tryPlay]);

  function toggle() {
    const next = !wanted;
    wantedRef.current = next;
    feedback.tap();
    setWanted(next);
    try {
      localStorage.setItem(KEY, next ? "on" : "off");
    } catch {
      /* ignore quota */
    }
  }

  function onClick() {
    if (wanted && !playing) {
      void tryPlay();
      return;
    }
    toggle();
  }

  return (
    <div className="music">
      <audio ref={audioRef} src={src()} loop preload="auto" />
      <button
        type="button"
        className={`music-btn${playing ? " playing" : ""}`}
        aria-pressed={wanted}
        onClick={onClick}
      >
        <span className="eq" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        {wanted
          ? playing
            ? pick({ zh: "音乐开", en: "Music on" })
            : pick({ zh: "点一下开声", en: "Tap for sound" })
          : pick({ zh: "音乐关", en: "Music off" })}
      </button>
      <p className="music-credit">Komiku · Chill Out Theme · CC0</p>
    </div>
  );
}
