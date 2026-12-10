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
  onOpenChange?: (open: boolean) => void;
};
export function Film({
  title,
  source,
  poster,
  full,
  children,
  className,
  label,
  onOpenChange,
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
          onOpenChange?.(true);
        }}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        className="film-dialog"
        aria-labelledby={id}
        onClose={() => {
          setOpen(false);
          onOpenChange?.(false);
        }}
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
