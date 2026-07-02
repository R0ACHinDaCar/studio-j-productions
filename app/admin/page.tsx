"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase-client";

const EASE = [0.22, 1, 0.36, 1] as const;
const ADMIN_EMAIL = "sjake7082@gmail.com";

const STATUSES = ["Inquiry", "Filming", "Editing", "Review", "Delivered", "Delivered / Paid"];

interface Client { id: string; name: string; email: string; }
interface Project {
  id: string; client_id: string; title: string; status: string;
  description: string | null; nas_link: string | null;
  invoice_link: string | null; created_at: string;
}
interface Message {
  id: string; project_id: string; sender: string;
  content: string; created_at: string;
}
interface Lead {
  id: string; name: string; email: string; phone: string | null;
  service: string; location: string; date: string | null;
  budget: string | null; details: string | null; created_at: string;
}

type Tab = "clients" | "leads" | "messages";

export default function AdminDashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("clients");
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);

  // New project form
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProject, setNewProject] = useState({
    client_id: "", title: "", status: "Inquiry",
    description: "", nas_link: "", invoice_link: "",
  });

  // Edit project
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<Project>>({});

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.email !== ADMIN_EMAIL) {
        router.push("/admin/login");
        return;
      }
      await fetchAll();
      setLoading(false);
    };
    init();
  }, []);

  const fetchAll = async () => {
    const [c, p, m, l] = await Promise.all([
      supabase.from("clients").select("*").order("created_at", { ascending: false }),
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("messages").select("*").order("created_at", { ascending: true }),
      supabase.from("leads").select("*").order("created_at", { ascending: false }),
    ]);
    if (c.data) setClients(c.data);
    if (p.data) setProjects(p.data);
    if (m.data) setMessages(m.data);
    if (l.data) setLeads(l.data);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
  };

  const handleStatusChange = async (projectId: string, status: string) => {
    await supabase.from("projects").update({ status }).eq("id", projectId);
    setProjects((prev) => prev.map((p) => p.id === projectId ? { ...p, status } : p));
  };

  const handleSaveEdit = async (projectId: string) => {
    await supabase.from("projects").update(editValues).eq("id", projectId);
    setProjects((prev) => prev.map((p) => p.id === projectId ? { ...p, ...editValues } : p));
    setEditingProject(null);
    setEditValues({});
  };

  const handleCreateProject = async () => {
    if (!newProject.client_id || !newProject.title) return;
    const { data } = await supabase.from("projects").insert([newProject]).select().single();
    if (data) {
      setProjects((prev) => [data, ...prev]);
      setShowNewProject(false);
      setNewProject({ client_id: "", title: "", status: "Inquiry", description: "", nas_link: "", invoice_link: "" });
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedProject) return;
    setSending(true);
    const { data } = await supabase.from("messages")
      .insert({ project_id: selectedProject, sender: "studio", content: newMessage.trim() })
      .select().single();
    if (data) {
      setMessages((prev) => [...prev, data]);
      setNewMessage("");
    }
    setSending(false);
  };

  const clientProjects = projects.filter((p) => p.client_id === selectedClient);
  const projectMessages = messages.filter((m) => m.project_id === selectedProject);
  const selectedClientName = clients.find((c) => c.id === selectedClient)?.name ?? "";

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "rgba(248,246,242,0.4)", fontFamily: "'Inter', sans-serif", fontSize: "13px" }}>Loading...</p>
      </div>
    );
  }

  return (
    <div style={styles.shell}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <p style={styles.sidebarBrand}>Studio J</p>
          <p style={styles.sidebarSub}>Admin</p>
        </div>

        <nav style={styles.sidebarNav}>
          {(["clients", "leads", "messages"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                ...styles.sidebarLink,
                backgroundColor: tab === t ? "rgba(248,246,242,0.08)" : "transparent",
                color: tab === t ? "#F8F6F2" : "rgba(248,246,242,0.4)",
              }}
            >
              {t === "clients" ? "Clients & Projects" : t === "leads" ? "Leads" : "Messages"}
            </button>
          ))}
        </nav>

        <button onClick={handleLogout} style={styles.sidebarLogout}>Sign Out</button>
      </aside>

      {/* Main content */}
      <main style={styles.main}>
        <AnimatePresence mode="wait">

          {/* ── Clients & Projects ── */}
          {tab === "clients" && (
            <motion.div
              key="clients"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: EASE }}
              style={styles.section}
            >
              <div style={styles.sectionHeader}>
                <h1 style={styles.sectionTitle}>Clients & Projects</h1>
                <button onClick={() => setShowNewProject(true)} style={styles.primaryBtn}>
                  + New Project
                </button>
              </div>

              {/* New project form */}
              <AnimatePresence>
                {showNewProject && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    style={styles.card}
                  >
                    <h3 style={styles.cardTitle}>New Project</h3>
                    <div style={styles.formGrid}>
                      <div style={styles.formField}>
                        <label style={styles.formLabel}>Client</label>
                        <select
                          value={newProject.client_id}
                          onChange={(e) => setNewProject({ ...newProject, client_id: e.target.value })}
                          style={styles.formInput}
                        >
                          <option value="">Select a client</option>
                          {clients.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                      <div style={styles.formField}>
                        <label style={styles.formLabel}>Project Title</label>
                        <input
                          type="text"
                          value={newProject.title}
                          onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                          style={styles.formInput}
                          placeholder="e.g. Summer Wedding Film"
                        />
                      </div>
                      <div style={styles.formField}>
                        <label style={styles.formLabel}>Status</label>
                        <select
                          value={newProject.status}
                          onChange={(e) => setNewProject({ ...newProject, status: e.target.value })}
                          style={styles.formInput}
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <div style={styles.formField}>
                        <label style={styles.formLabel}>Description</label>
                        <input
                          type="text"
                          value={newProject.description}
                          onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                          style={styles.formInput}
                          placeholder="Brief description"
                        />
                      </div>
                      <div style={styles.formField}>
                        <label style={styles.formLabel}>File Link (NAS)</label>
                        <input
                          type="text"
                          value={newProject.nas_link}
                          onChange={(e) => setNewProject({ ...newProject, nas_link: e.target.value })}
                          style={styles.formInput}
                          placeholder="https://..."
                        />
                      </div>
                      <div style={styles.formField}>
                        <label style={styles.formLabel}>Invoice Link</label>
                        <input
                          type="text"
                          value={newProject.invoice_link}
                          onChange={(e) => setNewProject({ ...newProject, invoice_link: e.target.value })}
                          style={styles.formInput}
                          placeholder="https://..."
                        />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
                      <button onClick={handleCreateProject} style={styles.primaryBtn}>Create Project</button>
                      <button onClick={() => setShowNewProject(false)} style={styles.ghostBtn}>Cancel</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Client list */}
              <div style={styles.clientList}>
                {clients.map((client) => {
                  const cProjects = projects.filter((p) => p.client_id === client.id);
                  const isExpanded = selectedClient === client.id;
                  return (
                    <div key={client.id} style={styles.clientCard}>
                      <button
                        onClick={() => setSelectedClient(isExpanded ? null : client.id)}
                        style={styles.clientHeader}
                      >
                        <div>
                          <p style={styles.clientName}>{client.name}</p>
                          <p style={styles.clientEmail}>{client.email}</p>
                        </div>
                        <div style={styles.clientMeta}>
                          <span style={styles.projectCount}>{cProjects.length} project{cProjects.length !== 1 ? "s" : ""}</span>
                          <span style={styles.chevron}>{isExpanded ? "↑" : "↓"}</span>
                        </div>
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: EASE }}
                            style={{ overflow: "hidden" }}
                          >
                            <div style={styles.projectsInner}>
                              {cProjects.length === 0 ? (
                                <p style={styles.emptyText}>No projects yet.</p>
                              ) : (
                                cProjects.map((project) => (
                                  <div key={project.id} style={styles.projectRow}>
                                    {editingProject === project.id ? (
                                      // Edit mode
                                      <div style={styles.editForm}>
                                        <div style={styles.formGrid}>
                                          <div style={styles.formField}>
                                            <label style={styles.formLabel}>Title</label>
                                            <input
                                              type="text"
                                              value={editValues.title ?? project.title}
                                              onChange={(e) => setEditValues({ ...editValues, title: e.target.value })}
                                              style={styles.formInput}
                                            />
                                          </div>
                                          <div style={styles.formField}>
                                            <label style={styles.formLabel}>Status</label>
                                            <select
                                              value={editValues.status ?? project.status}
                                              onChange={(e) => setEditValues({ ...editValues, status: e.target.value })}
                                              style={styles.formInput}
                                            >
                                              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                            </select>
                                          </div>
                                          <div style={styles.formField}>
                                            <label style={styles.formLabel}>File Link (NAS)</label>
                                            <input
                                              type="text"
                                              value={editValues.nas_link ?? project.nas_link ?? ""}
                                              onChange={(e) => setEditValues({ ...editValues, nas_link: e.target.value })}
                                              style={styles.formInput}
                                              placeholder="https://..."
                                            />
                                          </div>
                                          <div style={styles.formField}>
                                            <label style={styles.formLabel}>Invoice Link</label>
                                            <input
                                              type="text"
                                              value={editValues.invoice_link ?? project.invoice_link ?? ""}
                                              onChange={(e) => setEditValues({ ...editValues, invoice_link: e.target.value })}
                                              style={styles.formInput}
                                              placeholder="https://..."
                                            />
                                          </div>
                                        </div>
                                        <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
                                          <button onClick={() => handleSaveEdit(project.id)} style={styles.primaryBtn}>Save</button>
                                          <button onClick={() => { setEditingProject(null); setEditValues({}); }} style={styles.ghostBtn}>Cancel</button>
                                        </div>
                                      </div>
                                    ) : (
                                      // View mode
                                      <div style={styles.projectViewRow}>
                                        <div style={styles.projectInfo}>
                                          <p style={styles.projectTitle}>{project.title}</p>
                                          <div style={styles.projectLinks}>
                                            {project.nas_link && <a href={project.nas_link} target="_blank" rel="noopener noreferrer" style={styles.miniLink}>Files ↗</a>}
                                            {project.invoice_link && <a href={project.invoice_link} target="_blank" rel="noopener noreferrer" style={styles.miniLink}>Invoice ↗</a>}
                                          </div>
                                        </div>
                                        <div style={styles.projectActions}>
                                          <select
                                            value={project.status}
                                            onChange={(e) => handleStatusChange(project.id, e.target.value)}
                                            style={styles.statusSelect}
                                          >
                                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                          </select>
                                          <button
                                            onClick={() => { setEditingProject(project.id); setEditValues({ title: project.title, status: project.status, nas_link: project.nas_link ?? "", invoice_link: project.invoice_link ?? "" }); }}
                                            style={styles.editBtn}
                                          >
                                            Edit
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ── Leads ── */}
          {tab === "leads" && (
            <motion.div
              key="leads"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: EASE }}
              style={styles.section}
            >
              <div style={styles.sectionHeader}>
                <h1 style={styles.sectionTitle}>Leads</h1>
                <span style={styles.badge}>{leads.length} total</span>
              </div>

              <div style={styles.leadList}>
                {leads.length === 0 ? (
                  <p style={styles.emptyText}>No leads yet.</p>
                ) : (
                  leads.map((lead) => (
                    <div key={lead.id} style={styles.leadCard}>
                      <div style={styles.leadHeader}>
                        <div>
                          <p style={styles.leadName}>{lead.name}</p>
                          <a href={`mailto:${lead.email}`} style={styles.leadEmail}>{lead.email}</a>
                        </div>
                        <span style={styles.leadService}>{lead.service}</span>
                      </div>
                      <div style={styles.leadDetails}>
                        {[
                          ["Location", lead.location],
                          ["Date", lead.date],
                          ["Add-ons", lead.budget],
                          ["Phone", lead.phone],
                          ["Details", lead.details],
                        ].filter(([, v]) => v).map(([label, value]) => (
                          <div key={label as string} style={styles.leadDetail}>
                            <span style={styles.leadDetailLabel}>{label}</span>
                            <span style={styles.leadDetailValue}>{value}</span>
                          </div>
                        ))}
                      </div>
                      <p style={styles.leadDate}>
                        {new Date(lead.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {/* ── Messages ── */}
          {tab === "messages" && (
            <motion.div
              key="messages"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: EASE }}
              style={styles.section}
            >
              <div style={styles.sectionHeader}>
                <h1 style={styles.sectionTitle}>Messages</h1>
              </div>

              <div style={styles.messagesLayout}>
                {/* Client/project selector */}
                <div style={styles.messagesSidebar}>
                  {clients.map((client) => {
                    const cProjects = projects.filter((p) => p.client_id === client.id);
                    return (
                      <div key={client.id} style={styles.messageClientGroup}>
                        <p style={styles.messageClientName}>{client.name}</p>
                        {cProjects.map((project) => {
                          const unread = messages.filter(
                            (m) => m.project_id === project.id && m.sender === "client"
                          ).length;
                          return (
                            <button
                              key={project.id}
                              onClick={() => { setSelectedClient(client.id); setSelectedProject(project.id); }}
                              style={{
                                ...styles.messageProjectBtn,
                                backgroundColor: selectedProject === project.id
                                  ? "rgba(248,246,242,0.1)"
                                  : "transparent",
                                color: selectedProject === project.id
                                  ? "#F8F6F2"
                                  : "rgba(248,246,242,0.5)",
                              }}
                            >
                              {project.title}
                              {unread > 0 && <span style={styles.unreadDot}>{unread}</span>}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Thread */}
                <div style={styles.messageThread}>
                  {!selectedProject ? (
                    <div style={styles.noThreadSelected}>
                      <p style={styles.noThreadText}>Select a project to view messages</p>
                    </div>
                  ) : (
                    <>
                      <div style={styles.threadHeader}>
                        <p style={styles.threadTitle}>{selectedClientName}</p>
                        <p style={styles.threadSubtitle}>
                          {projects.find((p) => p.id === selectedProject)?.title}
                        </p>
                      </div>

                      <div style={styles.bubbles}>
                        {projectMessages.length === 0 ? (
                          <p style={styles.noThreadText}>No messages yet.</p>
                        ) : (
                          projectMessages.map((msg) => (
                            <div
                              key={msg.id}
                              style={{
                                ...styles.bubbleWrapper,
                                justifyContent: msg.sender === "studio" ? "flex-end" : "flex-start",
                              }}
                            >
                              <div style={{
                                ...styles.bubble,
                                backgroundColor: msg.sender === "studio" ? "#F8F6F2" : "rgba(248,246,242,0.08)",
                                color: msg.sender === "studio" ? "#111111" : "#F8F6F2",
                              }}>
                                <p style={styles.bubbleSender}>{msg.sender === "studio" ? "You" : selectedClientName}</p>
                                <p style={styles.bubbleContent}>{msg.content}</p>
                                <p style={styles.bubbleTime}>
                                  {new Date(msg.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div style={styles.replyBar}>
                        <textarea
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Reply..."
                          style={styles.replyInput}
                          rows={2}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                        />
                        <button
                          onClick={handleSendMessage}
                          disabled={!newMessage.trim() || sending}
                          style={{
                            ...styles.replyBtn,
                            opacity: !newMessage.trim() || sending ? 0.4 : 1,
                          }}
                        >
                          {sending ? "..." : "Send"}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles: Record<string, React.CSSProperties> = {
  shell: { display: "flex", minHeight: "100vh", backgroundColor: "#0a0a0a", paddingTop: "100px" },

  sidebar: {
    width: "220px",
    flexShrink: 0,
    backgroundColor: "#111111",
    borderRight: "1px solid rgba(248,246,242,0.06)",
    display: "flex",
    flexDirection: "column" as const,
    padding: "32px 16px",
    position: "sticky" as const,
    top: "100px",
    height: "calc(100vh - 100px)",
  },

  sidebarLogo: { marginBottom: "40px", padding: "0 8px" },
  sidebarBrand: {
    fontFamily: "'Georgia', serif",
    fontSize: "18px",
    fontWeight: 400,
    color: "#F8F6F2",
    margin: "0 0 2px",
  },
  sidebarSub: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "10px",
    fontWeight: 500,
    letterSpacing: "0.15em",
    textTransform: "uppercase" as const,
    color: "rgba(248,246,242,0.3)",
    margin: 0,
  },

  sidebarNav: { display: "flex", flexDirection: "column" as const, gap: "4px", flex: 1 },
  sidebarLink: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "13px",
    fontWeight: 400,
    textAlign: "left" as const,
    padding: "10px 12px",
    borderRadius: "4px",
    border: "none",
    cursor: "pointer",
    transition: "background-color 0.2s ease, color 0.2s ease",
  },

  sidebarLogout: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    fontWeight: 400,
    color: "rgba(248,246,242,0.3)",
    background: "none",
    border: "none",
    cursor: "pointer",
    textAlign: "left" as const,
    padding: "8px 12px",
    marginTop: "auto",
  },

  main: { flex: 1, overflowY: "auto" as const, padding: "48px" },
  section: { maxWidth: "900px" },

  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "32px",
  },

  sectionTitle: {
    fontFamily: "'Georgia', serif",
    fontSize: "28px",
    fontWeight: 400,
    color: "#F8F6F2",
    margin: 0,
  },

  badge: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "11px",
    fontWeight: 500,
    letterSpacing: "0.08em",
    color: "rgba(248,246,242,0.4)",
    backgroundColor: "rgba(248,246,242,0.06)",
    padding: "4px 12px",
    borderRadius: "20px",
  },

  primaryBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    fontWeight: 500,
    letterSpacing: "0.06em",
    color: "#111111",
    backgroundColor: "#F8F6F2",
    border: "none",
    borderRadius: "2px",
    padding: "10px 20px",
    cursor: "pointer",
  },

  ghostBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    fontWeight: 400,
    color: "rgba(248,246,242,0.5)",
    backgroundColor: "transparent",
    border: "1px solid rgba(248,246,242,0.15)",
    borderRadius: "2px",
    padding: "10px 20px",
    cursor: "pointer",
  },

  card: {
    backgroundColor: "rgba(248,246,242,0.04)",
    border: "1px solid rgba(248,246,242,0.08)",
    borderRadius: "4px",
    padding: "28px",
    marginBottom: "24px",
    overflow: "hidden",
  },

  cardTitle: {
    fontFamily: "'Georgia', serif",
    fontSize: "18px",
    fontWeight: 400,
    color: "#F8F6F2",
    margin: "0 0 20px",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px",
  },

  formField: { display: "flex", flexDirection: "column" as const, gap: "6px" },

  formLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "11px",
    fontWeight: 500,
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    color: "rgba(248,246,242,0.4)",
  },

  formInput: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "14px",
    padding: "10px 12px",
    border: "1px solid rgba(248,246,242,0.12)",
    borderRadius: "2px",
    backgroundColor: "rgba(248,246,242,0.06)",
    color: "#F8F6F2",
    outline: "none",
  },

  clientList: { display: "flex", flexDirection: "column" as const, gap: "8px" },

  clientCard: {
    backgroundColor: "rgba(248,246,242,0.03)",
    border: "1px solid rgba(248,246,242,0.08)",
    borderRadius: "4px",
    overflow: "hidden",
  },

  clientHeader: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "20px 24px",
    background: "none",
    border: "none",
    cursor: "pointer",
    textAlign: "left" as const,
  },

  clientName: {
    fontFamily: "'Georgia', serif",
    fontSize: "17px",
    fontWeight: 400,
    color: "#F8F6F2",
    margin: "0 0 4px",
  },

  clientEmail: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    color: "rgba(248,246,242,0.4)",
    margin: 0,
  },

  clientMeta: { display: "flex", alignItems: "center", gap: "16px" },

  projectCount: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "11px",
    color: "rgba(248,246,242,0.35)",
  },

  chevron: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    color: "rgba(248,246,242,0.3)",
  },

  projectsInner: {
    borderTop: "1px solid rgba(248,246,242,0.06)",
    padding: "16px 24px",
    display: "flex",
    flexDirection: "column" as const,
    gap: "12px",
  },

  projectRow: {
    backgroundColor: "rgba(248,246,242,0.04)",
    borderRadius: "4px",
    padding: "16px 20px",
  },

  projectViewRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "16px",
  },

  projectInfo: { flex: 1 },

  projectTitle: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "14px",
    fontWeight: 500,
    color: "#F8F6F2",
    margin: "0 0 6px",
  },

  projectLinks: { display: "flex", gap: "12px" },

  miniLink: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "11px",
    color: "rgba(248,246,242,0.4)",
    textDecoration: "none",
  },

  projectActions: { display: "flex", alignItems: "center", gap: "10px" },

  statusSelect: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    padding: "6px 10px",
    border: "1px solid rgba(248,246,242,0.12)",
    borderRadius: "2px",
    backgroundColor: "rgba(248,246,242,0.06)",
    color: "#F8F6F2",
    cursor: "pointer",
  },

  editBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "11px",
    fontWeight: 500,
    color: "rgba(248,246,242,0.5)",
    backgroundColor: "transparent",
    border: "1px solid rgba(248,246,242,0.12)",
    borderRadius: "2px",
    padding: "6px 12px",
    cursor: "pointer",
  },

  editForm: { width: "100%" },

  emptyText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "13px",
    color: "rgba(248,246,242,0.3)",
    margin: 0,
  },

  // Leads
  leadList: { display: "flex", flexDirection: "column" as const, gap: "12px" },

  leadCard: {
    backgroundColor: "rgba(248,246,242,0.03)",
    border: "1px solid rgba(248,246,242,0.08)",
    borderRadius: "4px",
    padding: "24px",
  },

  leadHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: "16px",
  },

  leadName: {
    fontFamily: "'Georgia', serif",
    fontSize: "18px",
    fontWeight: 400,
    color: "#F8F6F2",
    margin: "0 0 4px",
  },

  leadEmail: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "13px",
    color: "rgba(248,246,242,0.5)",
    textDecoration: "none",
  },

  leadService: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "11px",
    fontWeight: 500,
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    color: "#111111",
    backgroundColor: "#F8F6F2",
    padding: "4px 12px",
    borderRadius: "20px",
    flexShrink: 0,
  },

  leadDetails: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "12px",
    marginBottom: "16px",
  },

  leadDetail: { display: "flex", flexDirection: "column" as const, gap: "2px" },

  leadDetailLabel: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "10px",
    fontWeight: 500,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: "rgba(248,246,242,0.3)",
  },

  leadDetailValue: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "13px",
    color: "rgba(248,246,242,0.7)",
  },

  leadDate: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "11px",
    color: "rgba(248,246,242,0.25)",
    margin: 0,
  },

  // Messages
  messagesLayout: {
    display: "grid",
    gridTemplateColumns: "220px 1fr",
    gap: "0",
    height: "calc(100vh - 180px)",
    backgroundColor: "rgba(248,246,242,0.03)",
    border: "1px solid rgba(248,246,242,0.08)",
    borderRadius: "4px",
    overflow: "hidden",
  },

  messagesSidebar: {
    borderRight: "1px solid rgba(248,246,242,0.06)",
    overflowY: "auto" as const,
    padding: "16px",
    display: "flex",
    flexDirection: "column" as const,
    gap: "8px",
  },

  messageClientGroup: { display: "flex", flexDirection: "column" as const, gap: "2px" },

  messageClientName: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "10px",
    fontWeight: 600,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: "rgba(248,246,242,0.3)",
    margin: "8px 0 4px 8px",
  },

  messageProjectBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "13px",
    textAlign: "left" as const,
    padding: "8px 10px",
    borderRadius: "4px",
    border: "none",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    transition: "background-color 0.2s ease",
  },

  unreadDot: {
    fontSize: "10px",
    fontWeight: 600,
    backgroundColor: "#F8F6F2",
    color: "#111111",
    borderRadius: "10px",
    padding: "1px 6px",
  },

  messageThread: {
    display: "flex",
    flexDirection: "column" as const,
    overflow: "hidden",
  },

  threadHeader: {
    padding: "16px 20px",
    borderBottom: "1px solid rgba(248,246,242,0.06)",
  },

  threadTitle: {
    fontFamily: "'Georgia', serif",
    fontSize: "16px",
    fontWeight: 400,
    color: "#F8F6F2",
    margin: "0 0 2px",
  },

  threadSubtitle: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    color: "rgba(248,246,242,0.4)",
    margin: 0,
  },

  bubbles: {
    flex: 1,
    overflowY: "auto" as const,
    padding: "16px 20px",
    display: "flex",
    flexDirection: "column" as const,
    gap: "12px",
  },

  noThreadSelected: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  noThreadText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "13px",
    color: "rgba(248,246,242,0.25)",
    margin: 0,
    textAlign: "center" as const,
  },

  bubbleWrapper: { display: "flex" },

  bubble: {
    maxWidth: "72%",
    padding: "12px 16px",
    borderRadius: "4px",
  },

  bubbleSender: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "10px",
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    opacity: 0.5,
    margin: "0 0 4px",
  },

  bubbleContent: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "14px",
    fontWeight: 300,
    lineHeight: 1.5,
    margin: "0 0 6px",
  },

  bubbleTime: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "10px",
    opacity: 0.35,
    margin: 0,
  },

  replyBar: {
    display: "flex",
    gap: "10px",
    padding: "12px 16px",
    borderTop: "1px solid rgba(248,246,242,0.06)",
    alignItems: "flex-end",
  },

  replyInput: {
    flex: 1,
    fontFamily: "'Inter', sans-serif",
    fontSize: "13px",
    padding: "10px 12px",
    border: "1px solid rgba(248,246,242,0.12)",
    borderRadius: "2px",
    backgroundColor: "rgba(248,246,242,0.06)",
    color: "#F8F6F2",
    outline: "none",
    resize: "none" as const,
    lineHeight: 1.5,
  },

  replyBtn: {
    fontFamily: "'Inter', sans-serif",
    fontSize: "12px",
    fontWeight: 500,
    color: "#111111",
    backgroundColor: "#F8F6F2",
    border: "none",
    borderRadius: "2px",
    padding: "10px 18px",
    cursor: "pointer",
    flexShrink: 0,
  },
};