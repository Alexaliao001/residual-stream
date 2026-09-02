import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

const COLORS = ["#e07a3d", "#f0b07a", "#6d5cff", "#1f9d7c", "#ffd9a0"];

type Particle = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
  delay: number;
};

let seq = 0;

/**
 * 庆祝粒子迸发：从触发点向外飞散后消失。
 * 通过 celebrateAt(x, y) 触发；prefers-reduced-motion 时不渲染。
 */
export function BurstLayer(): ReactNode {
  const [bursts, setBursts] = useState<Particle[][]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onBurst = (e: Event) => {
      const { x, y, count = 26 } = (e as CustomEvent<{ x: number; y: number; count?: number }>).detail;
      const parts: Particle[] = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const dist = 60 + Math.random() * 120;
        return {
          id: seq++,
          x,
          y,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 30,
          rot: (Math.random() - 0.5) * 540,
          color: COLORS[i % COLORS.length]!,
          delay: Math.random() * 0.08,
        };
      });
      setBursts((prev) => [...prev.slice(-3), parts]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((p) => p !== parts));
      }, 1100);
    };
    window.addEventListener("rs-burst", onBurst);
    return () => window.removeEventListener("rs-burst", onBurst);
  }, []);

  if (bursts.length === 0) return null;
  return (
    <div className="burst" aria-hidden>
      {bursts.flat().map((p) => (
        <i
          key={p.id}
          style={
            {
              left: p.x,
              top: p.y,
              background: p.color,
              animationDelay: `${p.delay}s`,
              "--dx": `${p.dx}px`,
              "--dy": `${p.dy}px`,
              "--rot": `${p.rot}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function burstAt(el: Element | null, count = 22): void {
  if (!el) return;
  const r = el.getBoundingClientRect();
  window.dispatchEvent(
    new CustomEvent("rs-burst", {
      detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, count },
    }),
  );
}
