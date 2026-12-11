import "./desk.css";
import { collectionLink } from "@/lib/client-event";
import { member } from "@/lib/session";
import { deskProjectId, projectFields, type DeskProject } from "@/lib/studio";
import { byPriority, todayInStudio } from "@/lib/project-dates";
import { Admin } from "@/components/Admin";
export const metadata = { title: "Studio desk" };
export const dynamic = "force-dynamic";
async function allProjects(db: Awaited<ReturnType<typeof member>>["db"]) {
  const projects: DeskProject[] = [];
  const pageSize = 500;
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await db
      .from("projects")
      .select(
        `${projectFields},archive:studio_project_archive(reason)` as const,
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + pageSize - 1);
    if (error || !data) throw new Error("Studio projects unavailable");
    for (const { archive, ...project } of data) {
      projects.push({
        ...project,
        archived: Array.isArray(archive)
          ? archive.length > 0
          : Boolean(archive),
      });
    }
    if (data.length < pageSize) return projects.sort(byPriority);
  }
}
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string | string[] }>;
}) {
  const projectId = deskProjectId((await searchParams).project);
  const { db } = await member(true, projectId);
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
        "id,name,email,phone,service,location,date,budget,details,created_at,archived_at,brief",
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
      key={projectId ?? "desk"}
      initialProjectId={projectId}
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
