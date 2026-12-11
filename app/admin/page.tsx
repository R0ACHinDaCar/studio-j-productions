import "./desk.css";
import { collectionLink } from "@/lib/client-event";
import { member } from "@/lib/session";
import { projectFields, type Project } from "@/lib/studio";
import { byPriority, todayInStudio } from "@/lib/project-dates";
import { Admin } from "@/components/Admin";
export const metadata = { title: "Studio desk" };
export const dynamic = "force-dynamic";
async function allProjects(db: Awaited<ReturnType<typeof member>>["db"]) {
  const projects: Project[] = [];
  const pageSize = 500;
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await db
      .from("projects")
      .select(projectFields)
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + pageSize - 1);
    if (error || !data) throw new Error("Studio projects unavailable");
    projects.push(...data);
    if (data.length < pageSize) return projects.sort(byPriority);
  }
}
export default async function AdminPage() {
  const { db } = await member(true);
  const [clients, projects, notes, leads, outstanding] = await Promise.all([
    db
      .from("clients")
      .select("id,name,email,phone")
      .order("created_at", { ascending: false }),
    allProjects(db),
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
    db
      .from("studio_client_events")
      .select("id,project_id,kind")
      .in("state", ["queued", "failed", "sending"])
      .order("created_at"),
  ]);
  if (clients.error || notes.error || leads.error || outstanding.error)
    throw new Error("Studio data unavailable");
  return (
    <Admin
      clients={clients.data}
      projects={projects}
      today={todayInStudio()}
      notes={notes.data}
      leads={leads.data}
      outstanding={outstanding.data}
      studioCollection={collectionLink(
        process.env.STUDIO_DEFAULT_COLLECTION_URL || "",
      )}
    />
  );
}
