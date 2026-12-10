"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  type Client,
  type Note,
  type Project,
  type Lead,
  webLink,
} from "@/lib/studio";
import { SignOut } from "./Auth";
import { Icon } from "./Icon";
import { InviteForm, type Recipient } from "./InviteForm";
import { Thread } from "./Thread";
import { ProjectEditor } from "./ProjectEditor";
import { ShareProject } from "./ShareProject";

export function Admin({
  clients,
  projects,
  notes,
  leads,
}: {
  clients: Client[];
  projects: Project[];
  notes: Note[];
  leads: Lead[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"Clients" | "Inquiries" | "Messages">(
    "Clients",
  );
  const [clientId, setClientId] = useState(clients[0]?.id ?? ""),
    [projectId, setProjectId] = useState("");
  const [invite, setInvite] = useState<Recipient | null>(null);
  const [sharing, setSharing] = useState<{ project?: Project } | null>(null);
  const [editor, setEditor] = useState<"edit" | "new" | null>(null);
  const [search, setSearch] = useState(""),
    [notice, setNotice] = useState("");
  const filtered = clients.filter((c) =>
    (c.name + " " + c.email).toLowerCase().includes(search.toLowerCase()),
  );
  const client = clients.find((c) => c.id === clientId),
    clientProjects = projects.filter((p) => p.client_id === clientId);
  const project =
    clientProjects.find((p) => p.id === projectId) ?? clientProjects[0];
  function chooseClient(id: string) {
    setClientId(id);
    setProjectId("");
    setEditor(null);
    setNotice("");
  }
  function startInvite(recipient: Recipient) {
    setSharing(null);
    setInvite(recipient);
    setTab("Clients");
    setNotice("");
    window.scrollTo({ top: 0 });
  }
  function saved(id: string) {
    setEditor(null);
    setProjectId(id);
    setNotice("Project saved.");
    router.refresh();
  }
  function startShare(project?: Project) {
    setInvite(null);
    setSharing({ project });
    setTab("Clients");
    window.scrollTo({ top: 0 });
  }
  return (
    <main id="main" className="wrap workspace admin">
      <header className="workspace-heading">
        <div>
          <p className="label">Studio admin</p>
          <h1>Studio desk.</h1>
        </div>
        <SignOut />
      </header>
      <div className="admin-tools">
        <nav className="tabs" aria-label="Studio sections">
          {(["Clients", "Inquiries", "Messages"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t);
                setInvite(null);
                setSharing(null);
              }}
            >
              {t}
            </button>
          ))}
        </nav>
        <div className="button-row">
          <button className="button outline small" onClick={() => startShare()}>
            New one-off project
          </button>
          <button
            className="button ink small"
            onClick={() => startInvite({ name: "", email: "" })}
          >
            <Icon name="plus" size={16} />
            Invite client
          </button>
        </div>
      </div>
      {sharing && (
        <ShareProject
          key={sharing.project?.id ?? "new-share"}
          project={sharing.project}
          onClose={() => setSharing(null)}
          onCreated={(id, pid) => {
            chooseClient(id);
            setProjectId(pid);
            setSearch("");
            router.refresh();
          }}
        />
      )}
      {invite && (
        <InviteForm
          key={invite.email + String(invite.recovery)}
          initial={invite}
          onPrepared={(id) => {
            chooseClient(id);
            setSearch("");
          }}
          onClose={() => setInvite(null)}
        />
      )}
      {tab === "Clients" && (
        <div className="admin-columns">
          <aside className="workspace-card client-list">
            <label className="field">
              Find a client
              <input
                type="search"
                value={search}
                placeholder="Name or email"
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <div className="client-buttons">
              {filtered.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  aria-pressed={c.id === clientId}
                  onClick={() => {
                    chooseClient(c.id);
                    setInvite(null);
                    setSharing(null);
                  }}
                >
                  <strong>{c.name}</strong>
                  <span>{c.email}</span>
                </button>
              ))}
              {!filtered.length && (
                <p className="muted">No matching clients.</p>
              )}
            </div>
          </aside>
          <div className="admin-detail">
            {client ? (
              <>
                <section className="workspace-card">
                  <div className="card-title">
                    <div>
                      <p className="label">Client</p>
                      <h2>{client.name}</h2>
                      <p className="muted">
                        {client.email || "Project link access"}
                      </p>
                    </div>
                  </div>
                  <div className="button-row">
                    <button
                      className="button outline small"
                      onClick={() => startInvite(client)}
                    >
                      Create setup link
                    </button>
                    {client.email && (
                      <button
                        className="quiet-button"
                        onClick={() =>
                          startInvite({ ...client, recovery: true })
                        }
                      >
                        Reset access
                      </button>
                    )}
                  </div>
                </section>
                <section className="workspace-card">
                  <div className="card-title">
                    <h3>Projects</h3>
                    <button
                      className="quiet-button"
                      onClick={() => setEditor("new")}
                    >
                      Add project
                    </button>
                  </div>
                  {clientProjects.length ? (
                    <>
                      <label className="field">
                        Project
                        <select
                          value={project?.id}
                          onChange={(e) => {
                            setProjectId(e.target.value);
                            setEditor(null);
                            setNotice("");
                          }}
                        >
                          {clientProjects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      {project && (
                        <div className="admin-project">
                          <span className="status-chip">{project.status}</span>
                          {project.description && <p>{project.description}</p>}
                          <div className="button-row">
                            {webLink(project.nas_link) && (
                              <a
                                className="text-link"
                                href={webLink(project.nas_link)!}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Files
                              </a>
                            )}
                            {webLink(project.invoice_link) && (
                              <a
                                className="text-link"
                                href={webLink(project.invoice_link)!}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Invoice
                              </a>
                            )}
                            <button
                              className="quiet-button"
                              onClick={() => setEditor("edit")}
                            >
                              Edit project
                            </button>
                            <button
                              className="button outline small"
                              onClick={() => startShare(project)}
                            >
                              Share project
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="muted">
                      No projects yet. Add the first one above.
                    </p>
                  )}
                </section>
                {editor && (
                  <ProjectEditor
                    key={editor + clientId + (project?.id ?? "")}
                    clientId={clientId}
                    project={editor === "edit" ? project : undefined}
                    onSaved={saved}
                    onCancel={() => setEditor(null)}
                  />
                )}
                {notice && (
                  <p role="status" className="fine">
                    {notice}
                  </p>
                )}
                {project && (
                  <Thread
                    key={project.id}
                    projectId={project.id}
                    notes={notes.filter((n) => n.project_id === project.id)}
                    studio
                  />
                )}
              </>
            ) : (
              <section className="workspace-card">
                <h3>Select a client</h3>
                <p className="muted">
                  Choose a client or invite someone to start their workspace.
                </p>
              </section>
            )}
          </div>
        </div>
      )}
      {tab === "Inquiries" && (
        <section className="workspace-card">
          <h2>Project inquiries</h2>
          {leads.length ? (
            <div className="inbox">
              {leads.map((l) => (
                <details key={l.id}>
                  <summary>
                    <strong>{l.name}</strong>
                    <span>
                      {l.service} · {l.location}
                    </span>
                  </summary>
                  <div className="lead-details">
                    <a href={"mailto:" + l.email}>{l.email}</a>
                    {l.phone && <p>{l.phone}</p>}
                    {l.date && <p>Shoot date · {l.date}</p>}
                    {l.budget && <p>{l.budget}</p>}
                    {l.details && <p>{l.details}</p>}
                    <button
                      className="button outline small"
                      onClick={() =>
                        startInvite({ name: l.name, email: l.email })
                      }
                    >
                      Invite this client
                    </button>
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <p className="muted">New booking requests will appear here.</p>
          )}
        </section>
      )}
      {tab === "Messages" && (
        <section className="workspace-card">
          <h2>Messages</h2>
          <div className="inbox">
            {[...notes]
              .reverse()
              .filter(
                (n, i, arr) =>
                  arr.findIndex((row) => row.project_id === n.project_id) === i,
              )
              .map((n) => {
                const p = projects.find((row) => row.id === n.project_id);
                if (!p) return null;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      chooseClient(p.client_id);
                      setProjectId(p.id);
                      setTab("Clients");
                    }}
                  >
                    <strong>{p.title}</strong>
                    <span>
                      {n.sender === "studio" ? "Studio J" : "Client"} ·{" "}
                      {n.content}
                    </span>
                  </button>
                );
              })}
            {!notes.length && (
              <p className="muted">Project conversations will appear here.</p>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
