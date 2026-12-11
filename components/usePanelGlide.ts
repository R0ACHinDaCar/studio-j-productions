"use client";

import { useLayoutEffect, useRef } from "react";

/** Animate the live panel without replacing it or interrupting focus and drafts. */
export function usePanelGlide<T extends HTMLElement>(
  selection: string | boolean | undefined,
  order: number,
  scope?: string,
) {
  const panel = useRef<T>(null);
  const last = useRef({ selection, order, scope });
  const current = useRef<{ element: T; animation: Animation } | null>(null);

  useLayoutEffect(() => {
    const previous = last.current;
    last.current = { selection, order, scope };
    if (selection === previous.selection || scope !== previous.scope) return;
    const element = panel.current;
    if (
      !element?.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    // A second click can land mid-glide. Resume at the currently painted position.
    const active = current.current;
    const interrupted =
      active?.element === element && active.animation.playState === "running";
    const style = interrupted ? getComputedStyle(element) : null;
    const from = {
      opacity: style?.opacity ?? 0.46,
      transform:
        style?.transform ??
        `translate3d(${order < previous.order ? -12 : 12}px,0,0)`,
    };
    active?.animation.cancel();
    const animation = element.animate(
      [from, { opacity: 1, transform: "translate3d(0,0,0)" }],
      {
        duration: 300,
        easing: "cubic-bezier(.2,.78,.18,1)",
      },
    );
    current.current = { element, animation };
  }, [selection, order, scope]);

  useLayoutEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    function cancel() {
      current.current?.animation.cancel();
      current.current = null;
    }
    media?.addEventListener?.("change", cancel);
    return () => {
      cancel();
      media?.removeEventListener?.("change", cancel);
    };
  }, []);

  return panel;
}
