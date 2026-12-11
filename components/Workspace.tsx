"use client";
import { deliveryLinks } from "@/lib/delivery";
import { DeliveryResources } from "./DeliveryResources";
import { ProofPanel } from "./ProofPanel";
import { Activity, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { SignOut } from "./Auth";
import { Thread } from "./Thread";
import { ProjectBalance } from "./ProjectBalance";
import { formatDate } from "@/lib/project-dates";
import { InvoiceResource } from "./InvoiceResource";
import {
  type Client,
  type Note,
  type Project,
  nextStep,
  projectInvoiceHref,
  projectCoverHref,
  studioEmail,
  webLink,
} from "@/lib/studio";

function StudioArrival({
  firstName,
  arrivalId,
}: {
  firstName?: string;
  arrivalId?: string;
}) {
  const [visible, setVisible] = useState<string | null>(null);
  const handled = useRef<string | undefined>(undefined);

  useLayoutEffect(() => {
    if (!arrivalId || handled.current === arrivalId) return;
    handled.current = arrivalId;
    const url = new URL(window.location.href);
    if (url.searchParams.get("arrival") === arrivalId) {
      url.searchParams.delete("arrival");
      history.replaceState(
        history.state,
        "",
        url.pathname + url.search + url.hash,
      );
    }
    // A cached history entry can remount with the previous server response.
    try {
      if (sessionStorage.getItem("sj-last-studio-arrival") === arrivalId)
        return;
      sessionStorage.setItem("sj-last-studio-arrival", arrivalId);
    } catch {
      // The clean URL still prevents a replay on refresh when storage is unavailable.
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      setVisible(arrivalId);
  }, [arrivalId]);

  useEffect(() => {
    if (!visible) return;
    const dismiss = () => setVisible(null);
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
      key={visible}
      className="studio-arrival"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.animationName === "studio-matte-open") setVisible(null);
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
  arrivalId,
}: {
  client: Client | null;
  projects: Project[];
  notes: Note[];
  arrivalId?: string;
}) {
  // Revisited projects keep their unsent messages and time-coded review notes.
  const [recent, setRecent] = useState<string[]>(() =>
    projects[0] ? [projects[0].id] : [],
  );
  const project = projects.find((p) => p.id === recent.at(-1)) ?? projects[0];
  const firstName = client?.name.trim().split(/\s+/)[0];
  return (
    <main id="main" className="wrap workspace">
      <StudioArrival firstName={firstName} arrivalId={arrivalId} />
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
                aria-controls="studio-current-project"
                onChange={(event) => {
                  const id = event.currentTarget.value;
                  setRecent((prior) => [
                    ...prior.filter((seen) => seen !== id),
                    id,
                  ]);
                }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div id="studio-current-project">
            {projects
              .filter(
                (item) => item.id === project.id || recent.includes(item.id),
              )
              .map((item) => (
                <Activity
                  key={item.id}
                  mode={item.id === project.id ? "visible" : "hidden"}
                >
                  <StudioProject
                    project={item}
                    notes={notes}
                    switched={recent.length > 1}
                  />
                </Activity>
              ))}
          </div>
        </>
      )}
    </main>
  );
}

function StudioProject({
  project,
  notes,
  switched,
}: {
  project: Project;
  notes: Note[];
  switched: boolean;
}) {
  const files = deliveryLinks(
    project.photo_link,
    project.video_link,
    project.nas_link,
  );
  const invoice = projectInvoiceHref(project);
  const cover = projectCoverHref(project);
  return (
    <div className="studio-project-view" data-switched={switched}>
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
          {project.completion_date && (
            <p className="completion-date">
              Projected completion ·{" "}
              <time dateTime={project.completion_date}>
                {formatDate(project.completion_date)}
              </time>
            </p>
          )}
          {project.description && <p>{project.description}</p>}
          <div className="next-step">
            <strong>Next step</strong>
            <span>{nextStep(project.status, files.length > 0)}</span>
          </div>
        </div>
      </div>
      <ProofPanel projectId={project.id} />
      <div className="client-columns">
        <section className="workspace-card resources">
          <h3>Files & invoice</h3>
          <ProjectBalance cents={project.amount_due_cents} />
          <DeliveryResources links={files} />
          {webLink(project.collection_url) && (
            <a
              className="resource-link"
              href={webLink(project.collection_url)!}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="file" /> Upload requested files
            </a>
          )}
          <InvoiceResource
            href={invoice}
            paid={project.invoice_paid}
            paidOn={project.paid_on}
          />
          {!files.length &&
            !project.collection_url &&
            !invoice &&
            !project.invoice_paid && (
              <p className="muted">
                Your review links, final files, and invoice will appear here as
                Jake shares them.
              </p>
            )}
        </section>
        <Thread
          projectId={project.id}
          notes={notes.filter((n) => n.project_id === project.id)}
        />
      </div>
    </div>
  );
}
