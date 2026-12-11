"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import { Icon } from "./Icon";
import { SignOut } from "./Auth";
import { Thread } from "./Thread";
import {
  type Client,
  type Note,
  type Project,
  nextStep,
  studioArrivalCookie,
  studioArrivalUrl,
  studioEmail,
  webLink,
} from "@/lib/studio";

function StudioArrival({ firstName }: { firstName?: string }) {
  const [visible, setVisible] = useState(false);

  useLayoutEffect(() => {
    if (location.pathname + location.hash !== studioArrivalUrl) return;
    // Clean the history entry even if motion is disabled or the marker expired.
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
    if (!document.cookie.split(/;\s*/).includes(studioArrivalCookie + "=1"))
      return;
    document.cookie =
      studioArrivalCookie + "=; Path=/portal; Max-Age=0; SameSite=Lax";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const dismiss = () => setVisible(false);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", dismiss);
    window.addEventListener("keydown", dismiss, true);
    window.addEventListener("pointerdown", dismiss, true);
    window.addEventListener("pagehide", dismiss);
    return () => {
      motion.removeEventListener("change", dismiss);
      window.removeEventListener("keydown", dismiss, true);
      window.removeEventListener("pointerdown", dismiss, true);
      window.removeEventListener("pagehide", dismiss);
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <div
      className="studio-arrival"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.animationName === "studio-matte-open") setVisible(false);
      }}
    >
      <span className="arrival-title">
        {firstName ? firstName + "’s" : "Your"} <em>studio.</em>
      </span>
    </div>
  );
}

export function Workspace({
  client,
  projects,
  notes,
}: {
  client: Client | null;
  projects: Project[];
  notes: Note[];
}) {
  const [selected, setSelected] = useState(projects[0]?.id ?? "");
  const project = projects.find((p) => p.id === selected) ?? projects[0];
  const files = webLink(project?.nas_link ?? null),
    invoice = webLink(project?.invoice_link ?? null);
  const firstName = client?.name.trim().split(/\s+/)[0];
  const cover = webLink(project?.thumbnail_url ?? null);
  return (
    <main id="main" className="wrap workspace">
      <StudioArrival firstName={firstName} />
      <header className="workspace-heading">
        <div>
          <h1>{firstName ? firstName + "’s studio." : "Your studio."}</h1>
        </div>
        <SignOut />
      </header>
      {!project ? (
        <section className="workspace-card empty-state">
          <Icon name="film" size={32} />
          <h2>{client ? "Your first project" : "You’re signed in."}</h2>
          <p>
            {client
              ? "When Jake adds your project, you’ll find its updates and files here."
              : "Jake is connecting your project to this account. You can reach him directly for an update."}
          </p>
          <a className="text-link" href={"mailto:" + studioEmail}>
            Contact Jake
          </a>
        </section>
      ) : (
        <>
          {projects.length > 1 && (
            <label className="field switcher">
              Choose a project
              <select
                value={project.id}
                onChange={(e) => setSelected(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="project-overview">
            {cover && (
              <img
                className="project-cover"
                src={cover}
                alt=""
                referrerPolicy="no-referrer"
              />
            )}
            <div className="overview-body">
              <p className="label">Current project</p>
              <div className="project-title">
                <h2>{project.title}</h2>
                <span className="status-chip">{project.status}</span>
              </div>
              {project.description && <p>{project.description}</p>}
              <div className="next-step">
                <strong>Next step</strong>
                <span>{nextStep(project.status, Boolean(files))}</span>
              </div>
            </div>
          </div>
          <div className="client-columns">
            <section className="workspace-card resources">
              <h3>Files & invoice</h3>
              {files && (
                <a
                  className="resource-link"
                  href={files}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="file" /> Open project files
                </a>
              )}
              {invoice && (
                <a
                  className="resource-link"
                  href={invoice}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="invoice" /> View invoice
                </a>
              )}
              {!files && !invoice && (
                <p className="muted">
                  Your review links, final files, and invoice will appear here
                  as Jake shares them.
                </p>
              )}
            </section>
            <Thread
              key={project.id}
              projectId={project.id}
              notes={notes.filter((n) => n.project_id === project.id)}
            />
          </div>
        </>
      )}
    </main>
  );
}
