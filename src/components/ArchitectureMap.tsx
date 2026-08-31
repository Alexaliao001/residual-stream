import { CHAPTERS } from "../data/curriculum";
import { feedback } from "../lib/feedback";
import { pick, useLang } from "../lib/i18n";
import { hasPro, isFreeChapter } from "../lib/product";
import { go } from "../lib/router";
import type { Bi, ProgressState } from "../types";

const SLOTS: { id: string; x: number; y: number; w: number; h: number; label: Bi; chapter: string }[] = [
  { id: "tokens", x: 40, y: 28, w: 100, h: 42, label: { zh: "Token", en: "Tokens" }, chapter: "token" },
  { id: "embed", x: 168, y: 28, w: 132, h: 42, label: { zh: "Embed + 位置", en: "Embed + PE" }, chapter: "embed" },
  { id: "attn", x: 118, y: 118, w: 176, h: 48, label: { zh: "注意力", en: "Attention" }, chapter: "loom" },
  { id: "ffn", x: 118, y: 182, w: 176, h: 48, label: { zh: "FFN", en: "FFN" }, chapter: "block" },
  { id: "unembed", x: 92, y: 280, w: 108, h: 42, label: { zh: "Unembed", en: "Unembed" }, chapter: "predict" },
  { id: "sample", x: 216, y: 280, w: 100, h: 42, label: { zh: "采样", en: "Sample" }, chapter: "generate" },
  { id: "train", x: 348, y: 118, w: 96, h: 48, label: { zh: "训练", en: "Training" }, chapter: "train" },
  { id: "modern", x: 348, y: 182, w: 96, h: 48, label: { zh: "现代体", en: "Modern" }, chapter: "modern" },
];

export function ArchitectureMap({
  progress,
  here,
  onOpen,
}: {
  progress: ProgressState;
  here?: string;
  onOpen?: (id: string) => void;
}) {
  useLang();
  const done = (chapterId: string) => progress.chapters[chapterId]?.completed;
  return (
    <svg
      className="svg-map"
      viewBox="0 0 468 348"
      role="img"
      aria-label={pick({ zh: "可点击的 Transformer 架构图", en: "Clickable Transformer architecture map" })}
    >
      <defs>
        <filter id="filament-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
        </marker>
      </defs>
      <rect className="frame" x="92" y="96" width="228" height="152" rx="16" />
      <text className="map-muted" x="206" y="114" textAnchor="middle">
        {pick({ zh: "× N 层", en: "× N layers" })}
      </text>
      <line className="map-flow" x1="206" y1="70" x2="206" y2="96" markerEnd="url(#arrow)" />
      <line className="map-flow" x1="206" y1="248" x2="206" y2="280" markerEnd="url(#arrow)" />
      <path
        className="residual"
        d="M 92 178 H 64 V 108 H 92"
        fill="none"
        filter="url(#filament-glow)"
      />
      <path
        className="residual"
        d="M 92 230 H 52 V 178 H 92"
        fill="none"
        filter="url(#filament-glow)"
      />
      <text className="residual-label" x="36" y="156">
        {pick({ zh: "残差", en: "Residual" })}
      </text>
      {SLOTS.map((s) => {
        const chapter = CHAPTERS.find((c) => c.id === s.chapter);
        const isDone = Boolean(chapter && done(chapter.id));
        const isHere = here === s.id || here === s.chapter;
        const isLocked = !isFreeChapter(s.chapter) && !hasPro();
        const boxClass = `box${isDone ? " done" : ""}${isHere ? " here" : ""}${isLocked ? " locked" : ""}`;
        const label = pick(s.label);
        return (
          <g
            key={s.id}
            className="slot"
            tabIndex={0}
            role="link"
            aria-label={label}
            onClick={() => {
              feedback.tap();
              (onOpen ?? ((id: string) => go({ name: "chapter", id })))(s.chapter);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                (onOpen ?? ((id: string) => go({ name: "chapter", id })))(s.chapter);
              }
            }}
          >
            <rect className={boxClass} x={s.x} y={s.y} width={s.w} height={s.h} rx="12" />
            <text x={s.x + s.w / 2} y={s.y + s.h / 2 + 4} textAnchor="middle">
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
