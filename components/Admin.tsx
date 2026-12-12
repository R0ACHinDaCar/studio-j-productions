"use client";

import { deliveryLinks } from "@/lib/delivery";
import { DeliveryResources } from "./DeliveryResources";
import { SelectionRail } from "./SelectionRail";
import { usePanelGlide } from "./usePanelGlide";
import { ProjectArchiveControl } from "./ProjectArchiveControl";
import { InquiryInbox } from "./InquiryInbox";
import { ProjectDocuments } from "./ProjectDocuments";
import { ProofPanel } from "./ProofPanel";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  type Client,
  type Lead,
  type Note,
  type Project,
  type DeskProject,
  type Result,
  formatAmountDue,
  projectInvoiceHref,
  projectCoverHref,
} from "@/lib/studio";
import { SignOut } from "./Auth";
import { markProjectPaid } from "@/app/admin/actions";
import { Icon } from "./Icon";
import { InviteForm, type Recipient } from "./InviteForm";
import { DeskCalendar } from "./DeskCalendar";
import { formatDate, isComplete, todayInStudio } from "@/lib/project-dates";
import { ProjectEditor } from "./ProjectEditor";
import { ShareProject } from "./ShareProject";
import { Thread } from "./Thread";
import {
  ClientFollowup,
  FileRequest,
  PhoneField,
  RequestFilesButton,
} from "./ClientFollowup";
import { eventLabels, type OutstandingEvent } from "@/lib/client-event";

const sections = ["Projects", "Clients", "Inquiries", "Messages"] as const;
type Section = (typeof sections)[number];
type Tool =
  | { kind: "followup"; id: string }
  | { kind: "files"; project: Project }
  | { kind: "choose" }
  | { kind: "editor"; clientId: string; project?: Project }
  | { kind: "share"; project?: Project; contact?: string }
  | { kind: "invite"; recipient: Recipient };

function ToolDialog({
  label,
  close,
  children,
}: {
  label: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      const fallback = document.querySelector<HTMLElement>(
        ".desk-sections [aria-pressed='true']",
      );
      (previous instanceof HTMLElement && previous.isConnected
        ? previous
        : fallback
      )?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog?.open && !dialog.contains(document.activeElement))
      dialog.focus();
  }, [label]);
  return (
    <dialog
      tabIndex={-1}
      ref={ref}
      className="desk-dialog"
      aria-label={label}
      onCancel={(event) => {
        // Canceling a nested file chooser also bubbles a cancel event here.
        if (event.target === event.currentTarget) close();
      }}
    >
      {children}
    </dialog>
  );
}

function showMobileDetail(id: string) {
  if (window.innerWidth > 720) return;
  window.requestAnimationFrame(() => {
    const heading = document.getElementById(id);
    if (!heading || heading.closest("[hidden]")) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
}

function ListRow({
  title,
  subtitle,
  active,
  onClick,
  trailing,
}: {
  title: string;
  subtitle?: ReactNode;
  active?: boolean;
  onClick: () => void;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      className="desk-row"
      aria-pressed={active}
      onClick={onClick}
    >
      <span>
        <strong>{title}</strong>
        {subtitle && <small>{subtitle}</small>}
      </span>
      {trailing ?? (
        <span className="desk-chevron" aria-hidden="true">
          ›
        </span>
      )}
    </button>
  );
}

function ProjectPayment({ project }: { project: Project }) {
  const [result, action, pending] = useActionState(
    async (): Promise<Result> => {
      try {
        return await markProjectPaid(
          project.id,
          project.client_id,
          project.amount_due_cents,
        );
      } catch {
        return { error: "Couldn’t confirm payment. Please try again." };
      }
    },
    {},
  );

  return (
    <form className="desk-payment" action={action}>
      <p className="desk-balance">
        <span>Amount due</span>
        <strong>
          {project.amount_due_cents == null
            ? "Not set"
            : formatAmountDue(project.amount_due_cents)}
        </strong>
      </p>
      <span
        role="status"
        className={project.invoice_paid ? "status-chip" : "sr-only"}
      >
        {project.invoice_paid ? "Paid" : ""}
        {project.invoice_paid && project.paid_on && (
          <>
            {" "}
            ·{" "}
            <time dateTime={project.paid_on}>
              {formatDate(project.paid_on)}
            </time>
          </>
        )}
      </span>
      {!project.invoice_paid && (
        <button className="button outline small" disabled={pending}>
          {pending ? "Marking as paid…" : "Mark as paid"}
        </button>
      )}
      {result.error && !project.invoice_paid && (
        <p className="form-error" role="alert">
          {result.error}
        </p>
      )}
    </form>
  );
}

export function Admin({
  initialProjectId,
  today = todayInStudio(),
  clients,
  projects,
  notes,
  leads,
  outstanding = [],
  studioCollection = null,
}: {
  initialProjectId?: string;
  today?: string;
  clients: Client[];
  projects: DeskProject[];
  notes: Note[];
  leads: Lead[];
  outstanding?: OutstandingEvent[];
  studioCollection?: string | null;
}) {
  const router = useRouter();
  const [section, setSection] = useState<Section>("Projects");
  const sectionContent = usePanelGlide<HTMLDivElement>(
    section,
    sections.indexOf(section),
  );
  const initialProject = projects.find((p) => p.id === initialProjectId);
  const [archivedFolder, setArchivedFolder] = useState(
    Boolean(initialProject?.archived),
  );
  const archiveCount = projects.filter((p) => p.archived).length;
  const directory = projects.filter(
    (p) => Boolean(p.archived) === archivedFolder,
  );
  const [projectId, setProjectId] = useState(
    initialProject?.id ?? directory[0]?.id ?? "",
  );
  const [clientId, setClientId] = useState(
    initialProject?.client_id ??
      directory[0]?.client_id ??
      clients[0]?.id ??
      "",
  );
  const [projectSearch, setProjectSearch] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [messageProjectId, setMessageProjectId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [notice, setNotice] = useState("");
  const project = directory.find((p) => p.id === projectId) ?? directory[0];
  const invoiceHref = project && projectInvoiceHref(project);
  const coverHref = project && projectCoverHref(project);
  const client = clients.find((c) => c.id === clientId) ?? clients[0];
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const owner = project && clientById.get(project.client_id);
  const latest = new Map<string, Note>();
  for (const n of notes) latest.set(n.project_id, n);
  const conversations = projects
    .filter((p) => latest.has(p.id))
    .sort((a, b) =>
      latest.get(b.id)!.created_at.localeCompare(latest.get(a.id)!.created_at),
    );
  const messageProject =
    projects.find((p) => p.id === messageProjectId) ?? conversations[0];
  const listedThreads =
    messageProject && !latest.has(messageProject.id)
      ? [messageProject, ...conversations]
      : conversations;
  const messageOwner =
    messageProject && clientById.get(messageProject.client_id);
  const owed = projects.reduce(
    (sum, p) => sum + (p.invoice_paid ? 0 : (p.amount_due_cents ?? 0)),
    0,
  );
  const projectQuery = projectSearch.trim().toLowerCase();
  const visibleProjects = directory.filter((p) => {
    const c = clientById.get(p.client_id);
    return [p.title, p.status, c?.name, c?.email]
      .join(" ")
      .toLowerCase()
      .includes(projectQuery);
  });
  const clientQuery = clientSearch.trim().toLowerCase();
  const visibleClients = clients.filter((c) =>
    [c.name, c.email].join(" ").toLowerCase().includes(clientQuery),
  );
  const counts = {
    Projects: projects.length - archiveCount,
    Clients: clients.length,
    Inquiries: leads.filter((lead) => !lead.archived_at).length,
    Messages: conversations.length,
  };
  const clientProjects = projects.filter((p) => p.client_id === client?.id);
  const closeTool = () => setTool(null);

  const projectList = usePanelGlide<HTMLDivElement>(
    archivedFolder,
    Number(archivedFolder),
    section,
  );
  const projectDetail = usePanelGlide<HTMLDivElement>(
    project?.id,
    project ? directory.indexOf(project) : -1,
    section,
  );
  const clientDetail = usePanelGlide<HTMLElement>(
    client?.id,
    client ? clients.indexOf(client) : -1,
    section,
  );
  const threadDetail = usePanelGlide<HTMLDivElement>(
    messageProject?.id,
    messageProject ? listedThreads.indexOf(messageProject) : -1,
    section,
  );

  function openProject(p: DeskProject) {
    setArchivedFolder(Boolean(p.archived));
    setProjectId(p.id);
    setClientId(p.client_id);
    setProjectSearch("");
    setNotice("");
    setSection("Projects");
  }
  function openClient(c: Client) {
    setClientId(c.id);
    setClientSearch("");
    setSection("Clients");
  }
  function saved(id: string, ownerId: string, followupId?: string) {
    setArchivedFolder(Boolean(projects.find((p) => p.id === id)?.archived));
    setProjectId(id);
    setClientId(ownerId);
    setProjectSearch("");
    setSection("Projects");
    setNotice("Project saved.");
    if (followupId) setTool({ kind: "followup", id: followupId });
    else closeTool();
    router.refresh();
  }
  function openConversation(p: Project) {
    setMessageProjectId(p.id);
    setSection("Messages");
  }
  function startInvite(recipient: Recipient) {
    setTool({ kind: "invite", recipient });
  }

  return (
    <main id="main" className="wrap workspace admin studio-desk">
      <header className="workspace-heading desk-heading">
        <div>
          <p className="label">Studio admin</p>
          <h1>
            Studio <em>desk.</em>
          </h1>
        </div>
        <SignOut />
      </header>
      <SelectionRail
        as="nav"
        variant="underline"
        value={section}
        className="desk-sections"
        label="Studio sections"
      >
        {sections.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={section === name}
            onClick={() => {
              setNotice("");
              setSection(name);
            }}
          >
            {name} <span>{counts[name]}</span>
          </button>
        ))}
      </SelectionRail>

      <div ref={sectionContent} className="desk-section-content">
        {section === "Projects" && (
          <section aria-labelledby="desk-projects">
            <div className="desk-section-head">
              <div>
                <h2 id="desk-projects">Projects</h2>
                <p className="desk-outstanding">
                  Total outstanding <strong>{formatAmountDue(owed)}</strong>
                </p>
              </div>
              <button
                className="button ink small"
                onClick={() => setTool({ kind: "choose" })}
              >
                <Icon name="plus" size={16} />
                New project
              </button>
            </div>
            {notice && (
              <p role="status" className="fine">
                {notice}
              </p>
            )}
            <div className="desk-columns">
              <aside className="desk-directory" aria-label="Project directory">
                <SelectionRail
                  className="inquiry-mailboxes desk-project-folders"
                  value={archivedFolder}
                  label="Project folders"
                >
                  {[false, true].map((archived) => (
                    <button
                      key={String(archived)}
                      type="button"
                      aria-pressed={archivedFolder === archived}
                      onClick={() => {
                        setArchivedFolder(archived);
                        setProjectSearch("");
                        setNotice("");
                      }}
                    >
                      {archived ? "Archived" : "Active"}{" "}
                      <span>
                        {archived
                          ? archiveCount
                          : projects.length - archiveCount}
                      </span>
                    </button>
                  ))}
                </SelectionRail>
                <label className="field">
                  Find a project
                  <input
                    type="search"
                    placeholder="Project, client or status"
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                  />
                </label>
                <div className="desk-list" ref={projectList}>
                  {visibleProjects.map((p) => (
                    <ListRow
                      key={p.id}
                      title={p.title}
                      subtitle={
                        <>
                          {clientById.get(p.client_id)?.name}
                          <span className="desk-project-indicators">
                            <span
                              className="desk-billing-indicator"
                              data-state={
                                p.invoice_paid
                                  ? "paid"
                                  : p.amount_due_cents
                                    ? "due"
                                    : "none"
                              }
                            >
                              {p.invoice_paid
                                ? "Paid"
                                : p.amount_due_cents
                                  ? "Unpaid"
                                  : p.amount_due_cents === 0
                                    ? "No balance"
                                    : "No amount set"}
                            </span>
                            {p.completion_date && (
                              <span
                                className={
                                  !isComplete(p.status) &&
                                  p.completion_date < today
                                    ? "desk-overdue"
                                    : undefined
                                }
                              >
                                {!isComplete(p.status) &&
                                p.completion_date < today
                                  ? "Overdue · "
                                  : ""}
                                <time dateTime={p.completion_date}>
                                  {formatDate(p.completion_date)}
                                </time>
                              </span>
                            )}
                          </span>
                        </>
                      }
                      active={p.id === project?.id}
                      onClick={() => {
                        setProjectId(p.id);
                        setClientId(p.client_id);
                        setNotice("");
                        showMobileDetail("desk-project-detail");
                      }}
                    />
                  ))}
                  {!visibleProjects.length && (
                    <p className="desk-empty">
                      {projectQuery
                        ? "No matching projects."
                        : archivedFolder
                          ? "No archived projects."
                          : "No active projects."}
                    </p>
                  )}
                </div>
                <DeskCalendar projects={projects} today={today} />
              </aside>
              <div className="desk-detail" ref={projectDetail}>
                {project ? (
                  <article className="desk-sheet">
                    {coverHref && (
                      <img
                        className="desk-cover"
                        loading="lazy"
                        alt=""
                        src={coverHref}
                      />
                    )}
                    <div className="desk-sheet-body">
                      <div className="desk-project-meta">
                        {owner && (
                          <button
                            className="desk-owner"
                            onClick={() => openClient(owner)}
                          >
                            <Icon name="user" size={15} />
                            {owner.name}
                          </button>
                        )}
                        <span className="status-chip">{project.status}</span>
                      </div>
                      <h3
                        id="desk-project-detail"
                        className="desk-title"
                        tabIndex={-1}
                      >
                        {project.title}
                      </h3>
                      {project.completion_date && (
                        <p className="completion-date">
                          Projected completion ·{" "}
                          <time dateTime={project.completion_date}>
                            {formatDate(project.completion_date)}
                          </time>
                        </p>
                      )}
                      {project.description && (
                        <p className="desk-description">
                          {project.description}
                        </p>
                      )}
                      <div className="desk-actions">
                        <button
                          className="button ink small"
                          onClick={() => setTool({ kind: "share", project })}
                        >
                          Share project
                        </button>
                        <button
                          className="button outline small"
                          onClick={() =>
                            setTool({
                              kind: "editor",
                              clientId: project.client_id,
                              project,
                            })
                          }
                        >
                          Edit project
                        </button>
                        <RequestFilesButton
                          key={project.id}
                          project={project}
                          onEdit={() => setTool({ kind: "files", project })}
                          onDone={(id) => {
                            setTool({ kind: "followup", id });
                            router.refresh();
                          }}
                        />
                      </div>
                      {outstanding
                        .filter((event) => event.project_id === project.id)
                        .map((event) => (
                          <button
                            key={event.id}
                            className="quiet-button"
                            onClick={() =>
                              setTool({ kind: "followup", id: event.id })
                            }
                          >
                            {eventLabels[event.kind]} · Check email
                          </button>
                        ))}
                      <div className="desk-resources">
                        <ProjectPayment key={project.id} project={project} />
                        <DeliveryResources
                          links={deliveryLinks(
                            project.photo_link,
                            project.video_link,
                            project.nas_link,
                          )}
                        />
                        {invoiceHref && (
                          <a
                            href={invoiceHref}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Icon name="invoice" />
                            Invoice<span aria-hidden="true">↗</span>
                          </a>
                        )}
                      </div>
                    </div>
                    <ProjectArchiveControl
                      key={"archive-" + project.id}
                      projectId={project.id}
                      archived={Boolean(project.archived)}
                      onMoved={() =>
                        setNotice(
                          project.archived
                            ? "Project restored to Active."
                            : "Project moved to Archived.",
                        )
                      }
                    />
                    <ProjectDocuments key={"documents-" + project.id} projectId={project.id} clientId={project.client_id} />
                    <ProofPanel
                      key={project.id}
                      projectId={project.id}
                      studio
                    />
                    <div className="desk-conversation">
                      <div>
                        <h4>Project messages</h4>
                        <p>
                          {latest.get(project.id)?.content ||
                            "Send your client a project update."}
                        </p>
                      </div>
                      <button
                        className="quiet-button"
                        onClick={() => openConversation(project)}
                      >
                        Open conversation
                      </button>
                    </div>
                  </article>
                ) : (
                  <div className="desk-sheet desk-placeholder">
                    <Icon name="film" size={28} />
                    <h3>
                      {archivedFolder
                        ? "Project archive"
                        : projects.length
                          ? "No active projects"
                          : "Your first project"}
                    </h3>
                    <p>
                      {archivedFolder
                        ? "Projects move here automatically once delivered and paid."
                        : "Create a client studio project or a one-off password link."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {section === "Clients" && (
          <section aria-labelledby="desk-clients">
            <div className="desk-section-head">
              <h2 id="desk-clients">Clients</h2>
              <button
                className="button ink small"
                onClick={() => startInvite({ name: "", email: "" })}
              >
                <Icon name="plus" size={16} />
                Invite client
              </button>
            </div>
            <div className="desk-columns">
              <aside className="desk-directory" aria-label="Client directory">
                <label className="field">
                  Find a client
                  <input
                    type="search"
                    placeholder="Name or email"
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                  />
                </label>
                <div className="desk-list">
                  {visibleClients.map((c) => (
                    <ListRow
                      key={c.id}
                      title={c.name}
                      subtitle={c.email || "Project link access"}
                      active={c.id === client?.id}
                      onClick={() => {
                        setClientId(c.id);
                        showMobileDetail("desk-client-detail");
                      }}
                    />
                  ))}
                  {!visibleClients.length && (
                    <p className="desk-empty">
                      {clients.length
                        ? "No matching clients."
                        : "Your clients will appear here."}
                    </p>
                  )}
                </div>
              </aside>
              {client ? (
                <article
                  className="desk-sheet desk-sheet-body"
                  ref={clientDetail}
                >
                  <h3
                    id="desk-client-detail"
                    className="desk-title"
                    tabIndex={-1}
                  >
                    {client.name}
                  </h3>
                  {client.email && (
                    <a className="desk-contact" href={"mailto:" + client.email}>
                      {client.email}
                    </a>
                  )}
                  <PhoneField
                    key={client.id}
                    kind="client"
                    id={client.id}
                    phone={client.phone}
                  />
                  <div className="desk-group">
                    <div className="desk-group-head">
                      <h4>Client projects</h4>
                      <button
                        className="quiet-button"
                        onClick={() =>
                          setTool({ kind: "editor", clientId: client.id })
                        }
                      >
                        Add project
                      </button>
                    </div>
                    {clientProjects.map((p) => (
                      <ListRow
                        key={p.id}
                        title={p.title}
                        subtitle={p.status}
                        onClick={() => openProject(p)}
                      />
                    ))}
                    {!clientProjects.length && (
                      <p className="muted">No projects yet.</p>
                    )}
                  </div>
                  <div className="desk-group">
                    <h4>Client studio access</h4>
                    <p className="muted">
                      Share a personal setup link so {client.name} can sign in
                      to their studio.
                    </p>
                    <div className="desk-actions">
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
                  </div>
                </article>
              ) : (
                <div className="desk-sheet desk-placeholder">
                  <Icon name="user" size={28} />
                  <h3>No clients yet</h3>
                  <p>Invite a client to set up their personal studio.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {section === "Inquiries" && (
          <InquiryInbox
            leads={leads}
            onInvite={(lead) =>
              startInvite({
                name: lead.name,
                email: lead.email,
                phone: lead.phone,
              })
            }
            onShare={(lead) => setTool({ kind: "share", contact: lead.name })}
          />
        )}

        <section
          aria-labelledby="desk-messages"
          hidden={section !== "Messages"}
        >
          <div className="desk-section-head">
            <h2 id="desk-messages">Messages</h2>
          </div>
          <div className="desk-columns">
            <aside
              className="desk-directory desk-inbox"
              aria-label="Conversations"
            >
              <h3>Conversations</h3>
              <div className="desk-list">
                {listedThreads.map((p) => {
                  const n = latest.get(p.id);
                  const sender =
                    n?.sender === "studio"
                      ? "You"
                      : clientById.get(p.client_id)?.name || "Client";
                  return (
                    <ListRow
                      key={p.id}
                      title={p.title}
                      subtitle={
                        n ? sender + " · " + n.content : "New conversation"
                      }
                      active={messageProject?.id === p.id}
                      onClick={() => {
                        setMessageProjectId(p.id);
                        showMobileDetail("desk-message-detail");
                      }}
                    />
                  );
                })}
                {!listedThreads.length && (
                  <p className="desk-empty">No conversations yet.</p>
                )}
              </div>
            </aside>
            {messageProject ? (
              <div className="desk-sheet desk-thread" ref={threadDetail}>
                <div className="desk-sheet-body">
                  <p className="label">{messageOwner?.name}</p>
                  <h3
                    id="desk-message-detail"
                    className="desk-title"
                    tabIndex={-1}
                  >
                    {messageProject.title}
                  </h3>
                  <button
                    className="quiet-button"
                    onClick={() => openProject(messageProject)}
                  >
                    Open project
                  </button>
                </div>
                <Thread
                  key={messageProject.id}
                  projectId={messageProject.id}
                  studio
                  notes={notes.filter(
                    (n) => n.project_id === messageProject.id,
                  )}
                />
              </div>
            ) : (
              <div className="desk-sheet desk-placeholder">
                <Icon name="chat" size={28} />
                <h3>Project conversations</h3>
                <p>Open a project to send the first message.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {tool && (
        <ToolDialog
          label={
            {
              files: "Request files",
              followup: "Client follow-up",
              choose: "New project",
              editor:
                tool.kind === "editor" && tool.project
                  ? "Edit project"
                  : "New project",
              invite: "Client studio access",
              share: "Password-protected project access",
            }[tool.kind]
          }
          close={closeTool}
        >
          {tool.kind === "followup" && (
            <ClientFollowup key={tool.id} id={tool.id} onClose={closeTool} />
          )}
          {tool.kind === "files" && (
            <FileRequest
              project={tool.project}
              studioCollection={studioCollection}
              onClose={closeTool}
              onDone={(id) => {
                setTool({ kind: "followup", id });
                router.refresh();
              }}
            />
          )}
          {tool.kind === "choose" && (
            <div className="desk-dialog-body">
              <div className="card-title">
                <h2>New project</h2>
                <button
                  className="icon-button"
                  aria-label="Close new project"
                  onClick={closeTool}
                >
                  <Icon name="close" />
                </button>
              </div>
              <div className="desk-choice-list">
                <button
                  onClick={() =>
                    client
                      ? setTool({ kind: "editor", clientId: client.id })
                      : startInvite({ name: "", email: "" })
                  }
                >
                  <Icon name="user" />
                  <span>
                    <strong>Client studio project</strong>
                    <small>
                      {client
                        ? "Add a project to a client’s personal studio."
                        : "Invite your first client to their personal studio."}
                    </small>
                  </span>
                  <span aria-hidden="true">›</span>
                </button>
                <button onClick={() => setTool({ kind: "share" })}>
                  <Icon name="film" />
                  <span>
                    <strong>New one-off project</strong>
                    <small>Share one project with a link and a password.</small>
                  </span>
                  <span aria-hidden="true">›</span>
                </button>
              </div>
              {clients.length > 0 && (
                <button
                  className="quiet-button desk-invite-new"
                  onClick={() => startInvite({ name: "", email: "" })}
                >
                  Invite a new client
                </button>
              )}
            </div>
          )}
          {tool.kind === "editor" && (
            <>
              <div className="desk-editor-context">
                {tool.project ? (
                  <p className="label">{clientById.get(tool.clientId)?.name}</p>
                ) : (
                  <label className="field">
                    Client studio
                    <select
                      value={tool.clientId}
                      onChange={(e) =>
                        setTool({ ...tool, clientId: e.target.value })
                      }
                    >
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.email ? " · " + c.email : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <ProjectEditor
                project={tool.project}
                clientId={tool.clientId}
                onSaved={(id, followupId) =>
                  saved(id, tool.clientId, followupId)
                }
                onCancel={closeTool}
              />
            </>
          )}
          {tool.kind === "invite" && (
            <InviteForm
              initial={tool.recipient}
              onClose={closeTool}
              onPrepared={(id) => {
                setClientId(id);
                setClientSearch("");
                setSection("Clients");
              }}
            />
          )}
          {tool.kind === "share" && (
            <ShareProject
              project={tool.project}
              initialContact={tool.contact}
              onClose={closeTool}
              onCreated={(id, pid) => {
                setClientId(id);
                setArchivedFolder(false);
                setProjectId(pid);
                setProjectSearch("");
                setSection("Projects");
                router.refresh();
              }}
            />
          )}
        </ToolDialog>
      )}
    </main>
  );
}
