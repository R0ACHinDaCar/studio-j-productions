import { member } from "@/lib/session";
import { Workspace } from "@/components/Workspace";
import type { Note, Project } from "@/lib/studio";
import "./arrival.css";
export const metadata = { title: "Your studio" };
export const dynamic = "force-dynamic";
export default async function Portal({
  searchParams,
}: {
  searchParams: Promise<{ arrival?: string | string[] }>;
}) {
  const { db, user } = await member();
  const { arrival } = await searchParams;
  const arrivalId =
    typeof arrival === "string" &&
    /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(
      arrival,
    )
      ? arrival
      : undefined;
  const { data: client, error } = await db
    .from("clients")
    .select("id,name,email")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Workspace unavailable");
  let projects: Project[] = [],
    notes: Note[] = [];
  if (client) {
    const result = await db
      .from("projects")
      .select(
        "id,client_id,title,status,description,nas_link,invoice_link,thumbnail_url",
      )
      .eq("client_id", client.id)
      .order("created_at", { ascending: false });
    if (result.error) throw new Error("Projects unavailable");
    projects = result.data;
    if (projects.length) {
      const messages = await db
        .from("messages")
        .select("id,project_id,sender,content,created_at")
        .in(
          "project_id",
          projects.map((p) => p.id),
        )
        .order("created_at");
      if (messages.error) throw new Error("Messages unavailable");
      notes = messages.data;
    }
  }
  return (
    <Workspace
      client={client}
      projects={projects}
      notes={notes}
      arrivalId={arrivalId}
    />
  );
}
