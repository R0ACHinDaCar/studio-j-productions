"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import type { ProjectPhoto } from "@/lib/photographs";

type ViewerProps = {
  title: string;
  children: ReactNode;
  className: string;
  label: string;
  onOpenChange?: (open: boolean) => void;
};

function MediaDialog({
  title,
  children,
  className,
  label,
  onOpenChange,
  body,
}: ViewerProps & { body: ReactNode }) {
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
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        {open && (
          <div className="film-dialog-inner">
            <div className="dialog-top">
              <h2 id={id}>{title}</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => dialog.current?.close()}
                aria-label={"Close " + title}
              >
                <Icon name="close" />
              </button>
            </div>
            {body}
          </div>
        )}
      </dialog>
    </>
  );
}

export function Film({
  source,
  poster,
  full,
  mediaLabel = "Studio reel",
  ...viewer
}: ViewerProps & {
  source: string;
  poster: string;
  full?: string;
  mediaLabel?: string;
}) {
  return (
    <MediaDialog
      {...viewer}
      body={
        <>
          <video
            controls
            autoPlay
            playsInline
            preload="metadata"
            poster={poster}
            src={source}
            aria-label={viewer.title}
          />
          <div className="dialog-foot">
            <span>{mediaLabel} · No dialogue</span>
            {full && (
              <a href={full} target="_blank" rel="noopener noreferrer">
                View full project
              </a>
            )}
          </div>
        </>
      }
    />
  );
}

function GallerySlides({ images }: { images: readonly ProjectPhoto[] }) {
  const [index, setIndex] = useState(0);
  const step = (direction: number) =>
    setIndex(
      (current) => (current + images.length + direction) % images.length,
    );
  useEffect(() => {
    if (images.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      setIndex(
        (current) => (current + images.length + direction) % images.length,
      );
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [images.length]);
  const image = images[index];
  return (
    <figure className="gallery-slide">
      <img src={"/media/" + image.file} alt={image.alt} />
      <figcaption className="dialog-foot" aria-live="polite">
        <span>
          {index + 1} of {images.length}
        </span>
        {images.length > 1 && (
          <div className="gallery-controls">
            <button
              type="button"
              className="button small outline"
              onClick={() => step(-1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="button small outline"
              onClick={() => step(1)}
            >
              Next
            </button>
          </div>
        )}
      </figcaption>
    </figure>
  );
}

export function PhotoGallery({
  images,
  ...viewer
}: ViewerProps & { images: readonly ProjectPhoto[] }) {
  return <MediaDialog {...viewer} body={<GallerySlides images={images} />} />;
}
