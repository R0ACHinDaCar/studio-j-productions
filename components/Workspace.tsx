"use client";
import { useState } from "react";
import { Icon } from "./Icon";
import { SignOut } from "./Auth";
import { Thread } from "./Thread";
import {
  type Client,
  type Note,
  type Project,
  nextStep,
  studioEmail,
  webLink,
} from "@/lib/studio";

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
  const cover = webLink(project?.thumbnail_url ?? null);
  return (
    <main id="main" className="wrap workspace">
      <header className="workspace-heading">
        <div>
          <p className="label">Client portal</p>
          <h1>
            {client
              ? "Welcome, " +
                (client.name.trim().split(/\s+/)[0] || "there") +
                "."
              : "Your workspace."}
          </h1>
        </div>
        <SignOut />
      </header>
      {!project ? (
        <section className="workspace-card empty-state">
          <Icon name="film" size={32} />
          <h2>{client ? "Your workspace is ready." : "You’re signed in."}</h2>
          <p>
            {client
              ? "Your first project will appear here when Jake adds it."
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
