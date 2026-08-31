import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { isNativeApp } from "./native";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx ??= new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, gain: number, delay = 0, type: OscillatorType = "sine"): void {
  const c = audio();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* ignore */
  }
}

function vib(pattern: number | number[]): void {
  try {
    if (!isNativeApp()) {
      navigator.vibrate?.(pattern);
      return;
    }
    if (typeof pattern === "number") {
      void Haptics.impact({ style: ImpactStyle.Light });
      return;
    }
    void Haptics.impact({ style: ImpactStyle.Medium });
  } catch {
    /* no haptics hardware */
  }
}

export const feedback = {
  /** Light touch: buttons, chips, taps. */
  tap(): void {
    vib(8);
    tone(540, 0.045, 0.022);
  },
  /** Selecting something meaningful: a token, a pair, a head. */
  select(): void {
    vib(14);
    tone(660, 0.06, 0.03);
  },
  /** A goal was met / an answer revealed correct. */
  success(): void {
    vib([16, 40, 28]);
    tone(523.25, 0.08, 0.035);
    tone(783.99, 0.1, 0.035, 0.07);
  },
  /** Wrong answer. Firm but kind. */
  error(): void {
    vib(38);
    tone(196, 0.14, 0.04, 0, "triangle");
  },
  /** A layer lit up. */
  celebrate(): void {
    if (isNativeApp()) {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } else {
      vib([22, 50, 22, 50, 60]);
    }
    tone(523.25, 0.1, 0.04);
    tone(659.25, 0.1, 0.04, 0.08);
    tone(783.99, 0.12, 0.04, 0.16);
    tone(1046.5, 0.22, 0.035, 0.24);
  },
};
