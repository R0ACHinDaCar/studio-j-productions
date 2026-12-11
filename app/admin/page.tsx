import "./desk.css";
import { member } from "@/lib/session";
import { Admin } from "@/components/Admin";
export const metadata = { title: "Studio desk" };
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const { db } = await member(true);
  const [clients, projects, notes, leads] = await Promise.all([
    db
      .from("clients")
      .select("id,name,email")
      .order("created_at", { ascending: false }),
    db
      .from("projects")
      .select(
        "id,client_id,title,status,description,nas_link,invoice_link,thumbnail_url",
      )
      .order("created_at", { ascending: false }),
    db
      .from("messages")
      .select("id,project_id,sender,content,created_at")
      .order("created_at"),
    db
      .from("leads")
      .select(
        "id,name,email,phone,service,location,date,budget,details,created_at",
      )
      .order("created_at", { ascending: false }),
  ]);
  if (clients.error || projects.error || notes.error || leads.error)
    throw new Error("Studio data unavailable");
  return (
    <Admin
      clients={clients.data}
      projects={projects.data}
      notes={notes.data}
      leads={leads.data}
    />
  );
}
