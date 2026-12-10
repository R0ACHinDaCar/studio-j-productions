"use server";
import { member } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { studioEmail, type Result } from "@/lib/studio";

export async function sendNote(
  projectId: string,
  content: string,
  messageId: string,
): Promise<Result> {
  const { db, user } = await member();
  const text = typeof content === "string" ? content.trim() : "";
  if (!text || text.length > 4000 || !/^[a-f0-9-]{36}$/i.test(messageId))
    return { error: "Write a message of up to 4,000 characters." };
  // Read through the caller's RLS before writing. A client cannot post as the studio.
  const project = await db
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .maybeSingle();
  if (project.error || !project.data)
    return { error: "That project is unavailable." };
  const { error } = await db.from("messages").insert({
    id: messageId,
    project_id: projectId,
    sender: user.email?.toLowerCase() === studioEmail ? "studio" : "client",
    content: text,
  });
  if (error && error.code !== "23505")
    return { error: "Your message couldn’t be saved. Please try again." };
  revalidatePath("/portal");
  revalidatePath("/admin");
  return { ok: true };
}
