"use server";

import { revalidatePath } from "next/cache";
import { member } from "@/lib/session";

export async function setInquiryArchived(id: string, archived: boolean) {
  const { db } = await member(true);
  if (
    !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) ||
    typeof archived !== "boolean"
  )
    return { error: "Reopen the inquiry and try again." };
  const result = await db
    .from("leads")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (result.error || !result.data)
    return { error: "Couldn’t move this inquiry. Try again." };
  revalidatePath("/admin");
  return { ok: true };
}
