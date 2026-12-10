"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { filmstripFrames } from "@/lib/filmstrip";
import { Film } from "./Film";
import { Icon } from "./Icon";

const poster = "/media/reel-cover.webp";
const source = "/media/studio-reel.mp4";
const frames = [
  {
    src: poster,
    project: "Jake Smith",
    caption: "Studio reel",
    alt: "Film and photography by Jake Smith",
  },
  ...filmstripFrames,
];
const last = frames.length - 1;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function Reel() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const movie = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(true);
  const [screening, setScreening] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);

  const draw = useCallback((position: number, fold: number) => {
    const strip = rail.current;
    if (!strip) return;
    strip.style.setProperty("--cell-shift", String(-(position + 1.5)));
    const camera = strip.parentElement!;
    camera.style.setProperty("--inclination", `${fold * 10}deg`);
    camera.style.setProperty("--fold", String(fold));
    camera.style.setProperty("--pitch", `${fold * 12}deg`);
    setIndex(Math.round(position));
  }, []);

  useEffect(() => {
    const stage = section.current!;
    const sticky = pin.current!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let onScreen = true;
    function paint() {
      frame = 0;
      if (!onScreen || preference.matches) return;
      const top = stage.getBoundingClientRect().top + window.scrollY;
      const inset = parseFloat(getComputedStyle(sticky).top) || 0;
      const end = Math.max(
        1,
        top + stage.offsetHeight - sticky.offsetHeight - inset,
      );
      const progress = clamp(window.scrollY / end);
      const turn = clamp(progress / 0.34);
      draw(progress * last, turn * turn * (3 - 2 * turn));
    }
    function schedule() {
      if (!frame && onScreen && !preference.matches)
        frame = requestAnimationFrame(paint);
    }
    function motionChange() {
      setReduced(preference.matches);
      setAllowMotion(false);
      if (preference.matches) draw(0, 0);
      else schedule();
    }
    const resize = new ResizeObserver(schedule);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) schedule();
    });
    const videoObserver = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.1 },
    );
    observer.observe(stage);
    videoObserver.observe(movie.current!);
    resize.observe(sticky);
    motionChange();
    window.addEventListener("scroll", schedule, { passive: true });
    preference.addEventListener("change", motionChange);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      videoObserver.disconnect();
      resize.disconnect();
      preference.removeEventListener("change", motionChange);
      window.removeEventListener("scroll", schedule);
    };
  }, [draw]);

  useEffect(() => {
    const video = movie.current!;
    function syncPlayback() {
      if (
        document.hidden ||
        screening ||
        pausedByUser ||
        index !== 0 ||
        !visible ||
        (reduced && !allowMotion)
      ) {
        video.pause();
      } else {
        video.muted = true;
        video.play().catch(() => {});
      }
    }
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [screening, pausedByUser, index, visible, reduced, allowMotion]);

  function step(next: number) {
    if (next < 0 || next > last) return;
    if (reduced) {
      draw(next, 0);
      return;
    }
    const stage = section.current!;
    const sticky = pin.current!;
    const top = stage.getBoundingClientRect().top + window.scrollY;
    const end =
      top +
      stage.offsetHeight -
      sticky.offsetHeight -
      parseFloat(getComputedStyle(sticky).top);
    window.scrollTo({ top: (end * next) / last, behavior: "smooth" });
  }

  function togglePlayback() {
    const video = movie.current!;
    setPausedByUser(!video.paused);
    if (video.paused) {
      setAllowMotion(true);
      video.muted = true;
      video.play().catch(() => {});
    } else video.pause();
  }

  return (
    <section
      className="film-sequence"
      ref={section}
      aria-label="Studio reel and selected frames"
      aria-roledescription="carousel"
    >
      <div className="film-pin" ref={pin}>
        <div className="film-field">
          <div className="film-camera">
            <div className="film-stock" ref={rail}>
              <div className="film-leader leader-in" aria-hidden="true" />
              {frames.map((item, i) => (
                <div
                  className="exposure"
                  key={item.src}
                  aria-hidden={i !== index}
                >
                  <div className="exposure-window">
                    {i === 0 ? (
                      <>
                        <video
                          ref={movie}
                          muted
                          playsInline
                          loop
                          preload="metadata"
                          poster={poster}
                          src={source}
                          aria-label="15-second Studio J showreel"
                          onPlay={() => setPlaying(true)}
                          onPause={() => setPlaying(false)}
                        />
                        {index === 0 && (
                          <button
                            type="button"
                            className="preview-key"
                            onClick={togglePlayback}
                            aria-label={
                              playing
                                ? "Pause reel preview"
                                : "Play reel preview"
                            }
                          >
                            {playing ? (
                              <span className="pause-bars" />
                            ) : (
                              <Icon name="play" size={13} />
                            )}{" "}
                            <span>00:15</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <img
                        src={item.src}
                        alt={item.alt}
                        width="960"
                        height="540"
                        loading={i < 3 ? "eager" : "lazy"}
                      />
                    )}
                  </div>
                  <span className="stock-mark" aria-hidden="true">
                    STUDIO J &nbsp; ◆ &nbsp; {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
              ))}
              <div className="film-leader leader-out" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="frame-console wrap">
          <div className="frame-caption">
            <p className="frame-kicker">
              {frames[index].project} <span>/</span>{" "}
              {reduced ? "Selected frames" : "Scroll to explore"}
            </p>
            <p className="frame-title" key={index}>
              {frames[index].caption}
            </p>
          </div>
          <div className="frame-tools">
            <Film
              title="Studio reel"
              source={source}
              poster={poster}
              className="screen-reel"
              label="Watch the full studio reel"
              onOpenChange={setScreening}
            >
              <Icon name="play" size={12} /> Watch reel
            </Film>
            <div
              className="frame-steps"
              role="group"
              aria-label="Browse frames"
            >
              <button
                type="button"
                className="frame-key"
                disabled={index === 0}
                onClick={() => step(index - 1)}
                aria-label="Previous frame"
              >
                <span className="frame-chevron prev" />
              </button>
              <span
                className="frame-number"
                aria-label={`Frame ${index + 1} of ${frames.length}`}
              >
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(frames.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                className="frame-key"
                disabled={index === last}
                onClick={() => step(index + 1)}
                aria-label="Next frame"
              >
                <span className="frame-chevron" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
