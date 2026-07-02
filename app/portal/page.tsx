import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import PortalClient from "./PortalClient";



export default async function PortalPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");

  const { data: client } = await supabase
    .from("clients")
    .select("id, name, email")
    .eq("auth_user_id", user.id)
    .single();

  if (!client) {
    
    return (
      <main data-nav-theme="light" style={styles.main}>
        <div style={styles.pendingBox}>
          <p style={styles.pendingEyebrow}>Account Created</p>
          <h1 style={styles.pendingHeading}>You're in — almost.</h1>
          <p style={styles.pendingText}>
            Your account has been created successfully. Jake is currently
            setting up your client portal with your project details.
            You'll receive an email as soon as everything is ready.
          </p>
          <p style={styles.pendingText}>
            In the meantime, feel free to reach out directly at{" "}
            <a href="mailto:sjake7082@gmail.com" style={styles.pendingLink}>
              sjake7082@gmail.com
            </a>.
          </p>
        </div>
      </main>
    );
  }

  
  const { data: projects } = await supabase
    .from("projects")
    .select("id, title, status, description, nas_link, invoice_link, thumbnail_url, created_at")
    .eq("client_id", client.id)
    .order("created_at", { ascending: false });

  // Fetch messages for all of this client's projects
  const projectIds = (projects ?? []).map((p) => p.id);
  const { data: messages } = projectIds.length > 0
    ? await supabase
        .from("messages")
        .select("id, project_id, sender, content, created_at")
        .in("project_id", projectIds)
        .order("created_at", { ascending: true })
    : { data: [] };

  return (
    <PortalClient
      client={client}
      projects={projects ?? []}
      initialMessages={messages ?? []}
    />
  );
}



const styles: Record<string, React.CSSProperties> = {
  main: {
    minHeight: "100vh",
    backgroundColor: "#F8F6F2",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "160px 48px 100px",
  },
  pendingBox: {
    maxWidth: "520px",
    margin: "0 auto",
    textAlign: "center" as const,
  },
  pendingEyebrow: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "12px",
    fontWeight: 500,
    letterSpacing: "0.18em",
    textTransform: "uppercase" as const,
    color: "rgba(17,17,17,0.45)",
    margin: "0 0 16px",
  },
  pendingHeading: {
    fontFamily: "'Georgia', 'Times New Roman', serif",
    fontSize: "clamp(32px, 4vw, 44px)",
    fontWeight: 400,
    color: "#111111",
    margin: "0 0 20px",
  },
  pendingText: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "15px",
    fontWeight: 300,
    lineHeight: 1.7,
    color: "rgba(17,17,17,0.6)",
    margin: "0 0 12px",
  },
  pendingLink: {
    color: "#111111",
    textDecoration: "underline",
  },
  
  errorBox: {
    maxWidth: "480px",
    margin: "0 auto",
    textAlign: "center" as const,
  },
  
  errorText: {
    fontFamily: "'Inter', 'Helvetica Neue', sans-serif",
    fontSize: "15px",
    color: "rgba(17, 17, 17, 0.6)",
  },
};