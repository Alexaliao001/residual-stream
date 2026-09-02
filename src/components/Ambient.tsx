/**
 * 环境层：极淡的工程网格 + 沿残差流方向漂移的铜光粒子。
 * 粒子位置/时长在编译期固定，避免每次渲染闪烁；纯 CSS 动画，GPU 合成。
 */
const PARTICLES = [
  { left: "6%", top: "18%", size: 5, dur: 19, delay: 0, hue: "filament" },
  { left: "14%", top: "62%", size: 3, dur: 23, delay: 3, hue: "arc" },
  { left: "22%", top: "36%", size: 4, dur: 17, delay: 6, hue: "filament" },
  { left: "38%", top: "78%", size: 3, dur: 21, delay: 1, hue: "filament" },
  { left: "46%", top: "12%", size: 6, dur: 26, delay: 8, hue: "arc" },
  { left: "58%", top: "48%", size: 3, dur: 18, delay: 4, hue: "filament" },
  { left: "66%", top: "70%", size: 5, dur: 22, delay: 10, hue: "filament" },
  { left: "74%", top: "24%", size: 4, dur: 20, delay: 2, hue: "arc" },
  { left: "82%", top: "56%", size: 3, dur: 24, delay: 7, hue: "filament" },
  { left: "90%", top: "30%", size: 5, dur: 19, delay: 5, hue: "filament" },
  { left: "30%", top: "88%", size: 3, dur: 25, delay: 9, hue: "arc" },
  { left: "52%", top: "82%", size: 4, dur: 21, delay: 12, hue: "filament" },
] as const;

export function Ambient() {
  return (
    <div className="ambient" aria-hidden>
      <div className="ambient-grid" />
      {PARTICLES.map((p, i) => (
        <span
          key={i}
          className={`ambient-p ${p.hue}`}
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
