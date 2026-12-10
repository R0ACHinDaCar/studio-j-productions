"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";

type FilmProps = {
  title: string;
  source: string;
  poster: string;
  full?: string;
  children: React.ReactNode;
  className: string;
  label: string;
};
export function Film({
  title,
  source,
  poster,
  full,
  children,
  className,
  label,
}: FilmProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        className="film-dialog"
        aria-labelledby={id}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        {open && (
          <div className="film-dialog-inner">
            <div className="dialog-top">
              <h2 id={id}>{title}</h2>
              <button
                className="icon-button"
                onClick={() => dialog.current?.close()}
                aria-label="Close film"
              >
                <Icon name="close" />
              </button>
            </div>
            <video
              controls
              autoPlay
              playsInline
              preload="metadata"
              poster={poster}
              src={source}
              aria-label={title}
            />
            <div className="dialog-foot">
              <span>
                {full ? "Project excerpt" : "Studio reel"} · No dialogue
              </span>
              {full && (
                <a href={full} target="_blank" rel="noopener noreferrer">
                  View full project
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

export function Reel() {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = true;
    function draw() {
      frame = 0;
      if (!element || preference.matches || !visible) return;
      const rect = element.getBoundingClientRect();
      const p = Math.max(
        0,
        Math.min(
          1,
          (window.innerHeight * 0.55 - rect.top) / (window.innerHeight * 0.7),
        ),
      );
      element.style.setProperty("--travel", p.toFixed(4));
    }
    function schedule() {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    }
    function motion() {
      if (preference.matches) element?.style.removeProperty("--travel");
      else schedule();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    observer.observe(element);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", motion);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", motion);
    };
  }, []);
  return (
    <div className="reel-stage" ref={stage}>
      <div className="reel-window">
        <img
          className="reel-still"
          src="/media/reel-cover.webp"
          width="1920"
          height="1080"
          fetchPriority="high"
          alt="Daylight on the field as football players line up for the next play"
        />
        <div className="reel-overlay">
          <Film
            title="Studio reel"
            source="/media/studio-reel.mp4"
            poster="/media/reel-cover.webp"
            className="reel-play"
            label="Play the 15-second studio reel"
          >
            <span className="play-disc">
              <Icon name="play" size={18} />
            </span>
            <span>Play studio reel</span>
          </Film>
          <span className="timecode">00:15</span>
        </div>
      </div>
    </div>
  );
}
