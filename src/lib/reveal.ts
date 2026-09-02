import { useEffect, type RefObject } from "react";

/**
 * 滚动入场系统（仿参考页 data-reveal）：
 * 监听作用域内所有 [data-reveal] 元素，进入视口时加 .in 触发
 * CSS 里按 --i 交错的上移淡入。MutationObserver 保证动态渲染的
 * 课程步骤/实验室面板出现后自动纳入观察。
 * prefers-reduced-motion 时直接置为可见，不产生位移。
 */
export function useRevealScope(scopeRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pending = new Set<HTMLElement>();

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).classList.add("in");
            pending.delete(entry.target as HTMLElement);
            io.unobserve(entry.target);
          }
        }
      },
      { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );

    function track(el: HTMLElement): void {
      if (el.classList.contains("in")) return;
      if (reduced) {
        el.classList.add("in");
        return;
      }
      pending.add(el);
      io.observe(el);
    }

    scope.querySelectorAll<HTMLElement>("[data-reveal]").forEach(track);

    const mo = new MutationObserver(() => {
      scope.querySelectorAll<HTMLElement>("[data-reveal]:not(.in)").forEach(track);
    });
    mo.observe(scope, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
      pending.clear();
    };
  }, [scopeRef]);
}
