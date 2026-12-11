"use client";

import {
  useEffect,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Icon } from "./Icon";
import type { ProjectPhoto } from "@/lib/photographs";

type ViewerProps = {
  title: string;
  children: ReactNode;
  className: string;
  label: string;
  onOpenChange?: (open: boolean) => void;
  triggerTabIndex?: number;
};

function MediaDialog({
  title,
  children,
  className,
  label,
  onOpenChange,
  triggerTabIndex,
  body,
  previewSource,
  photo = false,
  initialAspect,
}: ViewerProps & {
  body: ReactNode;
  previewSource?: string;
  photo?: boolean;
  initialAspect?: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const id = useId();
  useLayoutEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  useEffect(() => {
    if (!preview) return;
    const stop = () => setPreview(false);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    document.addEventListener("visibilitychange", stop);
    motion.addEventListener("change", stop);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      motion.removeEventListener("change", stop);
    };
  }, [preview]);
  function dismiss() {
    const viewer = dialog.current;
    if (!viewer?.open || viewer.dataset.closing) return;
    const video = viewer.querySelector("video");
    if (video && !video.paused) video.pause();
    if (
      !viewer.animate ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      viewer.close();
      return;
    }
    viewer.dataset.closing = "true";
    const start = getComputedStyle(viewer);
    const animation = viewer.animate(
      [
        {
          opacity: start.opacity,
          transform: start.transform,
        },
        { opacity: 0, transform: "translateY(4px) scale(.992)" },
      ],
      { duration: 145, easing: "ease-in", fill: "forwards" },
    );
    const finish = () => {
      if (viewer.open) viewer.close();
      animation.cancel();
    };
    void animation.finished.then(finish, finish);
  }
  return (
    <>
      <button
        ref={trigger}
        tabIndex={triggerTabIndex}
        type="button"
        className={previewSource ? className + " has-preview" : className}
        aria-label={label}
        aria-haspopup="dialog"
        onPointerEnter={(event) => {
          if (
            previewSource &&
            !open &&
            event.pointerType !== "touch" &&
            matchMedia(
              "(any-hover: hover) and (prefers-reduced-motion: no-preference)",
            ).matches
          )
            setPreview(true);
        }}
        onPointerLeave={() => setPreview(false)}
        onPointerCancel={() => setPreview(false)}
        onClick={() => {
          setPreview(false);
          setOpen(true);
          onOpenChange?.(true);
        }}
      >
        {children}
        {preview && !open && previewSource && (
          <video
            className="hover-preview"
            src={previewSource}
            autoPlay
            muted
            playsInline
            loop
            aria-hidden="true"
            onPlaying={(event) => {
              event.currentTarget.dataset.playing = "true";
            }}
          />
        )}
      </button>
      <dialog
        ref={dialog}
        className={photo ? "film-dialog photo-dialog" : "film-dialog"}
        style={
          initialAspect
            ? ({ "--media-aspect": initialAspect } as CSSProperties)
            : undefined
        }
        aria-labelledby={id}
        onCancel={(event) => {
          event.preventDefault();
          dismiss();
        }}
        onClose={() => {
          if (dialog.current) delete dialog.current.dataset.closing;
          setOpen(false);
          onOpenChange?.(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dismiss();
        }}
      >
        {open && (
          <div className="film-dialog-inner">
            <div className="dialog-top">
              <h2 id={id}>{title}</h2>
              <button
                type="button"
                className="icon-button"
                autoFocus
                onClick={dismiss}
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

function fitMedia(element: HTMLElement, width: number, height: number) {
  if (width && height)
    element
      .closest("dialog")
      ?.style.setProperty("--media-aspect", String(width / height));
}

export function Film({
  source,
  poster,
  full,
  mediaLabel = "Studio reel",
  mediaDetail = "No dialogue",
  hoverPreview = false,
  initialAspect,
  ...viewer
}: ViewerProps & {
  source: string;
  poster: string;
  full?: string;
  mediaLabel?: string;
  mediaDetail?: string;
  hoverPreview?: boolean;
  initialAspect?: number;
}) {
  return (
    <MediaDialog
      {...viewer}
      previewSource={hoverPreview ? source : undefined}
      initialAspect={initialAspect}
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
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              fitMedia(video, video.videoWidth, video.videoHeight);
              video.dataset.ready = "true";
            }}
          />
          <div className="dialog-foot">
            <span>
              {mediaLabel} · {mediaDetail}
            </span>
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
  const [slide, setSlide] = useState<{
    index: number;
    under: number | null;
    ready: boolean;
  }>({
    index: 0,
    under: null,
    ready: false,
  });
  const step = useCallback(
    (direction: number) => {
      setSlide((current) => ({
        index: (current.index + images.length + direction) % images.length,
        under: current.ready ? current.index : current.under,
        ready: false,
      }));
    },
    [images.length],
  );
  useEffect(() => {
    if (images.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [images.length, step]);
  const { index, under, ready } = slide;
  const image = images[index];
  const markReady = () =>
    setSlide((current) =>
      current.index === index && !current.ready
        ? { ...current, ready: true }
        : current,
    );
  return (
    <figure className="gallery-slide">
      <div className="gallery-frame" data-ready={ready}>
        <img
          key={image.file}
          src={"/media/" + image.file}
          alt={image.alt}
          onLoad={(event) => {
            const image = event.currentTarget;
            fitMedia(image, image.naturalWidth, image.naturalHeight);
            markReady();
          }}
          onError={markReady}
        />
        {under !== null && under !== index && (
          <img
            className="gallery-under"
            src={"/media/" + images[under].file}
            alt=""
            aria-hidden="true"
          />
        )}
      </div>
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
  return (
    <MediaDialog {...viewer} photo body={<GallerySlides images={images} />} />
  );
}
