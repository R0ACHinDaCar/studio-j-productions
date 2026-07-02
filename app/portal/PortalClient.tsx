"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase-client";



const EASE = [0.22, 1, 0.36, 1] as const;

interface Project {
  id: string;
  title: string;
  status: string;
  description: string | null;
  nas_link: string | null;
  invoice_link: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

interface Message {
  id: string;
  project_id: string;
  sender: string;
  content: string;
  created_at: string;
}

interface Props {
  client: { id: string; name: string; email: string };
  projects: Project[];
  initialMessages: Message[];
}

export default function PortalClient({ client, projects, initialMessages }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [tab, setTab] = useState<"projects" | "messages">("projects");
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [selectedProject, setSelectedProject] = useState<string>(
    projects[0]?.id ?? ""
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (tab === "messages") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, tab]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/portal/login");
    router.refresh();
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedProject) return;
    setSending(true);

    const { data, error } = await supabase
      .from("messages")
      .insert({
        project_id: selectedProject,
        sender: "client",
        content: newMessage.trim(),
      })
      .select()
      .single();

    if (!error && data) {
      setMessages((prev) => [...prev, data]);
      setNewMessage("");
    }
    setSending(false);
  };

  const projectMessages = messages.filter(
    (m) => m.project_id === selectedProject
  );

  const selectedProjectTitle =
    projects.find((p) => p.id === selectedProject)?.title ?? "Project";

  return (
    <main data-nav-theme="light" style={styles.main}>
      <div style={styles.inner}>

        {/* Header */}
        <div style={styles.header}>
          <div>
            <p style={styles.eyebrow}>Client Portal</p>
            <h1 style={styles.heading}>
              Welcome, {client.name.split(" ")[0]}
            </h1>
          </div>

          {/* Logout button */}
          <button onClick={handleLogout} style={styles.logoutBtn}>
            Sign Out
          </button>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          {(["projects", "messages"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                ...styles.tab,
                color: tab === t ? "#111111" : "rgba(17,17,17,0.4)",
                borderBottom: tab === t
                  ? "2px solid #111111"
                  : "2px solid transparent",
              }}
            >
              {t === "projects" ? "Projects" : "Messages"}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          {tab === "projects" ? (
            <motion.div
              key="projects"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              {projects.length === 0 ? (
                <p style={styles.empty}>No projects yet — check back soon.</p>
              ) : (
                <div style={styles.projectList}>
                  {projects.map((project) => (
                    <div key={project.id} style={styles.projectCard}>
                      {project.thumbnail_url && (
                        <div style={styles.thumbnailWrapper}>
                          <img
                            src={project.thumbnail_url}
                            alt={project.title}
                            style={styles.thumbnail}
                          />
                        </div>
                      )}
                      <div style={styles.cardContent}>
                        <div style={styles.projectHeader}>
                          <h2 style={styles.projectTitle}>{project.title}</h2>
                          <span style={styles.statusBadge}>{project.status}</span>
                        </div>
                        {project.description && (
                          <p style={styles.projectDescription}>{project.description}</p>
                        )}
                        <div style={styles.linkRow}>
                          {project.nas_link && (
                            <a href={project.nas_link} target="_blank" rel="noopener noreferrer" style={styles.linkButton}>
                              View Files →
                            </a>
                          )}
                          {project.invoice_link && (
                            <a href={project.invoice_link} target="_blank" rel="noopener noreferrer" style={styles.linkButton}>
                              View Invoice →
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="messages"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: EASE }}
              style={styles.messagesWrapper}
            >
              {/* Project selector if multiple projects */}
              {projects.length > 1 && (
                <div style={styles.projectSelector}>
                  <label style={styles.selectorLabel}>Project</label>
                  <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    style={styles.selectorInput}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Message thread */}
              <div style={styles.messageThread}>
                {projectMessages.length === 0 ? (
                  <div style={styles.emptyMessages}>
                    <p style={styles.emptyMessagesText}>
                      No messages yet for <strong>{selectedProjectTitle}</strong>.<br />
                      Send a message below and Jake will get back to you.
                    </p>
                  </div>
                ) : (
                  projectMessages.map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        ...styles.messageBubbleWrapper,
                        justifyContent: msg.sender === "client" ? "flex-end" : "flex-start",
                      }}
                    >
                      <div
                        style={{
                          ...styles.messageBubble,
                          backgroundColor: msg.sender === "client" ? "#111111" : "#ffffff",
                          color: msg.sender === "client" ? "#F8F6F2" : "#111111",
                          borderColor: msg.sender === "client"
                            ? "#111111"
                            : "rgba(17,17,17,0.1)",
                        }}
                      >
                        <p style={styles.messageSender}>
                          {msg.sender === "client" ? "You" : "Studio J"}
                        </p>
                        <p style={styles.messageContent}>{msg.content}</p>
                        <p style={styles.messageTime}>
                          {new Date(msg.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message input */}
              <div style={styles.messageInputWrapper}>
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  style={styles.messageInput}
                  rows={3}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
                <motion.button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || sending}
                  style={{
                    ...styles.sendBtn,
                    opacity: !newMessage.trim() || sending ? 0.4 : 1,
                    cursor: !newMessage.trim() || sending ? "default" : "pointer",
                  }}
                  whileHover={newMessage.trim() && !sending ? { backgroundColor: "#333333" } : {}}
                  transition={{ duration: 0.2 }}
                >
                  {sending ? "Sending..." : "Send"}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles: Record<string, React.CSSProperties> = {
  main: {
    minHeight: "100vh",
    backgroundColor: "#F8F6F2",
    padding: "160px 48px 100px",
  },

  inner: {
    maxWidth: "880px",
    margin: "0 auto",
  },

  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: "40px",
    gap: "24px",
  },

  eyebrow: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "12px",
    fontWeight: 500,
    letterSpacing: "0.18em",
    textTransform: "uppercase" as const,
    color: "rgba(17,17,17,0.45)",
    margin: "0 0 12px",
  },

  heading: {
    fontFamily: "'Georgia', 'Times New Roman', serif",
    fontSize: "clamp(28px, 4vw, 44px)",
    fontWeight: 400,
    color: "#111111",
    margin: 0,
  },

  logoutBtn: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "12px",
    fontWeight: 500,
    letterSpacing: "0.08em",
    color: "rgba(17,17,17,0.45)",
    background: "none",
    border: "1px solid rgba(17,17,17,0.15)",
    borderRadius: "2px",
    padding: "8px 16px",
    cursor: "pointer",
    flexShrink: 0,
    marginTop: "8px",
  },

  tabs: {
    display: "flex",
    gap: "0",
    borderBottom: "1px solid rgba(17,17,17,0.1)",
    marginBottom: "40px",
  },

  tab: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "13px",
    fontWeight: 500,
    letterSpacing: "0.04em",
    background: "none",
    border: "none",
    padding: "12px 24px 12px 0",
    cursor: "pointer",
    marginBottom: "-1px",
    transition: "color 0.2s ease, border-bottom 0.2s ease",
  },

  projectList: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "24px",
  },

  empty: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "15px",
    color: "rgba(17,17,17,0.5)",
  },

  projectCard: {
    display: "flex",
    flexDirection: "row" as const,
    backgroundColor: "#ffffff",
    border: "1px solid rgba(17,17,17,0.1)",
    borderRadius: "4px",
    overflow: "hidden",
  },

  thumbnailWrapper: {
    flexShrink: 0,
    width: "220px",
    backgroundColor: "#1a1a1a",
  },

  thumbnail: {
    width: "100%",
    height: "100%",
    objectFit: "cover" as const,
    display: "block",
  },

  cardContent: {
    flex: 1,
    padding: "32px",
    minWidth: 0,
  },

  projectHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "12px",
    flexWrap: "wrap" as const,
    gap: "12px",
  },

  projectTitle: {
    fontFamily: "'Georgia', 'Times New Roman', serif",
    fontSize: "22px",
    fontWeight: 400,
    color: "#111111",
    margin: 0,
  },

  statusBadge: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "11px",
    fontWeight: 500,
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    color: "#111111",
    backgroundColor: "rgba(17,17,17,0.06)",
    padding: "6px 14px",
    borderRadius: "20px",
  },

  projectDescription: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "15px",
    fontWeight: 300,
    lineHeight: 1.6,
    color: "rgba(17,17,17,0.6)",
    margin: "0 0 24px",
  },

  linkRow: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap" as const,
  },

  linkButton: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "13px",
    fontWeight: 500,
    letterSpacing: "0.05em",
    color: "#111111",
    textDecoration: "none",
    border: "1px solid rgba(17,17,17,0.2)",
    borderRadius: "2px",
    padding: "10px 20px",
  },

  // Messages
  messagesWrapper: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "16px",
  },

  projectSelector: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "6px",
  },

  selectorLabel: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "11px",
    fontWeight: 500,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: "rgba(17,17,17,0.4)",
  },

  selectorInput: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "14px",
    padding: "10px 14px",
    border: "1px solid rgba(17,17,17,0.15)",
    borderRadius: "4px",
    backgroundColor: "#ffffff",
    color: "#111111",
    maxWidth: "320px",
  },

  messageThread: {
    backgroundColor: "#ffffff",
    border: "1px solid rgba(17,17,17,0.1)",
    borderRadius: "4px",
    padding: "24px",
    minHeight: "320px",
    maxHeight: "480px",
    overflowY: "auto" as const,
    display: "flex",
    flexDirection: "column" as const,
    gap: "16px",
  },

  emptyMessages: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 0",
  },

  emptyMessagesText: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "14px",
    fontWeight: 300,
    lineHeight: 1.7,
    color: "rgba(17,17,17,0.45)",
    textAlign: "center" as const,
    margin: 0,
  },

  messageBubbleWrapper: {
    display: "flex",
  },

  messageBubble: {
    maxWidth: "72%",
    padding: "14px 18px",
    borderRadius: "4px",
    border: "1px solid",
  },

  messageSender: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "10px",
    fontWeight: 600,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    opacity: 0.5,
    margin: "0 0 6px",
  },

  messageContent: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "14px",
    fontWeight: 300,
    lineHeight: 1.6,
    margin: "0 0 8px",
  },

  messageTime: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "10px",
    opacity: 0.4,
    margin: 0,
  },

  messageInputWrapper: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "12px",
  },

  messageInput: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "14px",
    padding: "14px 16px",
    border: "1px solid rgba(17,17,17,0.15)",
    borderRadius: "4px",
    backgroundColor: "#ffffff",
    color: "#111111",
    outline: "none",
    resize: "none" as const,
    lineHeight: 1.6,
  },

  sendBtn: {
    alignSelf: "flex-end" as const,
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "12px",
    fontWeight: 500,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    color: "#F8F6F2",
    backgroundColor: "#111111",
    border: "none",
    borderRadius: "2px",
    padding: "12px 28px",
  },
};