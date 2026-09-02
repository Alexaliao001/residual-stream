/**
 * 台面聚光灯：文字 ↔ 实验台联动的轻量总线。
 * 课程文字里的指令词点击后调用 spotlight()，LabHost 区域闪光并滚入视口。
 */
const EVENT = "rs-bench-spotlight";

export function spotlight(): void {
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onSpotlight(fn: () => void): () => void {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
