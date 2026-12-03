"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import styles from "./FeaturedProjects.module.css";

interface Project {
  slug: string;
  title: string;
  category: string;
  thumbnail: string;
  video: string;
}

const projects: Project[] = [
  {
    slug: "https://ug.link/endeavor/filemgr/share-download/?id=e9fcd40de8f24a93b57cba82b49cd565",
    title: "Battle Bots",
    category: "Promotional Content",
    thumbnail: "/projects/placeholder-1.JPG",
    video: "/projects/placeholder-1.mp4",
  },
  {
    slug: "https://ug.link/endeavor/filemgr/share-download/?id=99fa82b9fc0340b6abbba59db670beb9",
    title: "FRC Georgia State Recap",
    category: "Event",
    thumbnail: "/projects/placeholder-2.JPG",
    video: "/projects/placeholder-2.mp4",
  },
  {
    slug: "https://ug.link/endeavor/filemgr/share-download/?id=06683b38119b48238d4cf956b0c6a41e",
    title: "Commercial Air Systems",
    category: "Promotional Content",
    thumbnail: "/projects/placeholder-3.JPG",
    video: "/projects/placeholder-3.mp4",
  },
];

export default function FeaturedProjects() {
  return (
    <section id="selected-work" data-nav-theme="light" className={styles.section} aria-labelledby="selected-work-title">
      <div className={styles.inner}>
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}><span aria-hidden="true" /> The portfolio</p>
            <h2 id="selected-work-title">Selected work<span>.</span></h2>
          </div>
          <p className={styles.description}>A closer look at the people, places, and stories we’ve filmed.</p>
        </div>

        <div className={styles.grid}>
          {projects.map((project, i) => <ProjectCard key={project.slug} project={project} index={i} />)}
        </div>
      </div>
    </section>
  );
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const isPreviewing = useRef(false);
  const [playing, setPlaying] = useState(false);

  function startPreview() {
    const element = video.current;
    if (!element || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    isPreviewing.current = true;
    void element.play().catch(() => {
      // Unsupported media or blocked playback should leave the photo visible.
    });
  }

  function stopPreview() {
    isPreviewing.current = false;
    setPlaying(false);
    if (video.current) {
      video.current.pause();
      video.current.currentTime = 0;
    }
  }

  return (
    <a
      href={project.slug}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.card}
      onPointerEnter={startPreview}
      onPointerLeave={stopPreview}
      onPointerCancel={stopPreview}
    >
      <div className={styles.media}>
        <Image src={project.thumbnail} alt="" fill sizes="(max-width: 600px) 92vw, (max-width: 960px) 45vw, 30vw" className={styles.image} />
        <video
          ref={video}
          src={project.video}
          className={styles.video}
          data-playing={playing}
          preload="none"
          muted
          loop
          playsInline
          aria-hidden="true"
          onPlaying={() => setPlaying(isPreviewing.current)}
          onPause={() => setPlaying(false)}
          onError={() => setPlaying(false)}
        />
        <span className={styles.index} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      </div>
      <div className={styles.caption}>
        <div>
          <p className={styles.category}>{project.category}</p>
          <h3>{project.title}</h3>
        </div>
        <span className={styles.arrow}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <span className="sr-only"> (opens in a new tab)</span>
      </div>
    </a>
  );
}
