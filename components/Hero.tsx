"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./Hero.module.css";

export default function Hero() {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const intent = useRef<"auto" | "play" | "pause">("auto");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = video.current;
    const hero = section.current;
    if (!element || !hero) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean };
    }).connection;
    let visible = false;

    function syncPlayback() {
      if (!element) return;
      const allowed = intent.current === "play" ||
        (intent.current === "auto" && !reducedMotion.matches && !connection?.saveData);
      if (!visible || document.hidden || !allowed) {
        element.pause();
        return;
      }
      if (!element.hasAttribute("src")) element.src = "/hero-web.mp4";
      void element.play().catch(() => {
        // The poster and all content remain usable if autoplay or decoding fails.
      });
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.25 });
    observer.observe(hero);
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      element.pause();
    };
  }, []);

  function togglePlayback() {
    const element = video.current;
    if (!element) return;
    if (!element.paused) {
      intent.current = "pause";
      element.pause();
      return;
    }
    intent.current = "play";
    if (!element.hasAttribute("src")) element.src = "/hero-web.mp4";
    void element.play().catch(() => {
      // Leave the control in its play state if the browser cannot play the reel.
    });
  }

  return (
    <section ref={section} className={styles.hero} data-nav-theme="dark" aria-labelledby="hero-title">
      <video
        ref={video}
        className={styles.video}
        poster="/hero-poster.webp"
        preload="none"
        muted
        loop
        playsInline
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      <div className={styles.shade} aria-hidden="true" />

      <div className={styles.frame}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}><span aria-hidden="true" /> Independent studio · Georgia</p>
          <h1 className={styles.title} id="hero-title">Your story.<br /><em>Elevated.</em></h1>
          <p className={styles.intro}>Cinematic films for brands, events, and people with a story worth telling.</p>
          <div className={styles.actions}>
            <Link href="/book" className={styles.primary}>Start a project <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" /></svg></Link>
            <a href="#selected-work" className={styles.secondary}>See our work <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 3v9m-4-4 4 4 4-4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
          </div>
        </div>
        <div className={styles.meta}>
          <span>Studio J Productions</span>
          <button type="button" className={styles.playback} onClick={togglePlayback}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"><path d={playing ? "M6 4v8m4-8v8" : "M5 3.5 12 8l-7 4.5v-9Z"} stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" /></svg> {playing ? "Pause reel" : "Play reel"}
          </button>
        </div>
      </div>
    </section>
  );
}
