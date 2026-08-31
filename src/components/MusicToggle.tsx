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
  const tick = (now: number) => {
    const u = Math.min(1, (now - t0) / ms);
    el.volume = from + (to - from) * u;
    if (u < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function MusicToggle() {
  useLang();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [wanted, setWanted] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== "off";
    } catch {
      return true;
    }
  });
  const [playing, setPlaying] = useState(false);

  const tryPlay = useCallback(async () => {
    const el = audioRef.current;
    if (!el || !wanted) return;
    try {
      if (el.paused) el.volume = 0;
      await el.play();
      fade(el, VOL, 1200);
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }, [wanted]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!wanted) {
      fade(el, 0, 350);
      const id = window.setTimeout(() => {
        el.pause();
        setPlaying(false);
      }, 360);
      return () => window.clearTimeout(id);
    }
    void tryPlay();
    if (playing) return;
    const kick = () => {
      void tryPlay();
    };
    window.addEventListener("pointerdown", kick);
    return () => window.removeEventListener("pointerdown", kick);
  }, [wanted, tryPlay, playing]);

  function toggle() {
    const next = !wanted;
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
