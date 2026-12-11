import { useEffect, useRef, useState } from "react";
import { projectCoverHref, type Project } from "@/lib/studio";
import { Icon } from "./Icon";

function projectInitials(title: string) {
  const words = title.trim().split(/\s+/u);
  const first = Array.from(words[0])[0] ?? "";
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return (first + last).toLocaleUpperCase() || "SJ";
}

export function ProjectPicker({
  projects,
  selected,
  onSelect,
}: {
  projects: Project[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const rail = strip.current;
    if (!rail) return;
    function measure() {
      if (!rail) return;
      const left = rail.scrollLeft > 2;
      const right = rail.scrollWidth - rail.clientWidth - rail.scrollLeft > 2;
      setEdges((prev) =>
        prev.left === left && prev.right === right ? prev : { left, right },
      );
    }
    measure();
    rail.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(rail);
    return () => {
      rail.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [projects.length]);

  function browse(direction: number) {
    const rail = strip.current;
    if (rail) rail.scrollBy({ left: direction * rail.clientWidth * 0.85 });
  }

  return (
    <div className="project-picker">
      <div className="project-picker-head">
        <h2 id="studio-projects-label">Your projects</h2>
        {(edges.left || edges.right) && (
          <div className="project-picker-arrows">
            <button
              type="button"
              aria-label="Scroll projects left"
              aria-controls="studio-project-options"
              disabled={!edges.left}
              onClick={() => browse(-1)}
            >
              <span aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Scroll projects right"
              aria-controls="studio-project-options"
              disabled={!edges.right}
              onClick={() => browse(1)}
            >
              <span aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div
        ref={strip}
        className="project-picker-strip"
        id="studio-project-options"
        role="radiogroup"
        aria-labelledby="studio-projects-label"
      >
        {projects.map((project) => {
          const cover = projectCoverHref(project);
          return (
            <label key={project.id} className="project-pick" title={project.title}>
              <input
                className="sr-only"
                type="radio"
                name="studio-project"
                value={project.id}
                checked={selected === project.id}
                aria-label={project.title}
                aria-describedby={"pick-status-" + project.id}
                aria-controls="studio-current-project"
                onChange={() => onSelect(project.id)}
              />
              <span className="project-pick-cover" aria-hidden="true">
                <span className="project-initials">{projectInitials(project.title)}</span>
                {cover && (
                  <img
                    key={cover}
                    src={cover}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                    }}
                  />
                )}
              </span>
              <span className="project-pick-caption">
                <strong>{project.title}</strong>
                <span id={"pick-status-" + project.id}>{project.status}</span>
              </span>
              <span className="project-pick-check" aria-hidden="true">
                <Icon name="check" size={13} />
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
