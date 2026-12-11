"use server";

import { revalidatePath } from "next/cache";
import { member } from "@/lib/session";

export async function setProjectArchived(projectId: string, archived: boolean) {
  const { db } = await member(true);
  if (
    !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(projectId) ||
    typeof archived !== "boolean"
  )
    return { error: "Choose a project and try again." };
  const membership = db.from("studio_project_archive");
  const { error } = archived
    ? await membership.insert({ project_id: projectId, reason: "manual" })
    : await membership.delete().eq("project_id", projectId);
  if (error && !(archived && error.code === "23505"))
    return { error: "Couldn’t move this project. Try again." };
  revalidatePath("/admin");
  return { ok: true };
}
