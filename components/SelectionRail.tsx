"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import "./selection-rail.css";

const controls = "button[aria-pressed], a[aria-current], a[href]";
const selected = '[aria-pressed="true"], [aria-current="page"]';

export function SelectionRail({
  as: Tag = "div",
  className = "",
  label,
  value,
  variant = "pill",
  children,
}: {
  as?: "nav" | "div";
  className?: string;
  label: string;
  value: string | boolean | null;
  variant?: "pill" | "underline";
  children: ReactNode;
}) {
  const container = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const rail = container.current!;
    function measure() {
      const control = rail.querySelector<HTMLElement>(selected);
      const item = control?.getBoundingClientRect();
      if (!item?.width || !item.height) {
        delete rail.dataset.selectionVisible;
        return;
      }
      const box = rail.getBoundingClientRect();
      const x = item.left - box.left - rail.clientLeft + rail.scrollLeft;
      const y = item.top - box.top - rail.clientTop + rail.scrollTop;
      rail.style.setProperty("--selection-x", x + "px");
      rail.style.setProperty(
        "--selection-y",
        (variant === "underline" ? y + item.height - 1 : y) + "px",
      );
      rail.style.setProperty("--selection-width", item.width + "px");
      rail.style.setProperty(
        "--selection-height",
        (variant === "underline" ? 2 : item.height) + "px",
      );
      rail.dataset.selectionReady = "";
      rail.dataset.selectionVisible = "";
      if (variant === "underline") rail.dataset.underlineReady = "";
    }
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    rail
      .querySelectorAll(controls)
      .forEach((control) => observer.observe(control));
    return () => observer.disconnect();
  }, [value, variant]);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        container.current = node;
      }}
      className={`selection-rail ${className}`.trim()}
      data-selection-style={variant}
      role={Tag === "div" ? "group" : undefined}
      aria-label={label}
    >
      {children}
    </Tag>
  );
}
