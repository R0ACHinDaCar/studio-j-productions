"use server";
import { revalidatePath } from "next/cache";
import { member } from "@/lib/session";
import { statuses, webLink, type Result } from "@/lib/studio";

export async function issueLink(
  name: string,
  email: string,
  recovery: boolean,
  clientId?: string,
): Promise<{
  error?: string;
  path?: string;
  ready?: boolean;
  clientId?: string;
}> {
  const { db } = await member(true);
  const { data, error } = await db.functions.invoke("studio-invite", {
    body: { name, email, clientId, mode: recovery ? "recovery" : "invite" },
  });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    return {
      error:
        detail?.error ||
        "The setup link couldn’t be created. Please try again.",
    };
  }
  if (
    !data?.clientId ||
    (!data.ready &&
      !/^\/join#(invite|recovery)=[a-f0-9]{32,160}$/i.test(data.path ?? ""))
  )
    return { error: "The setup link is unavailable. Please try again." };
  revalidatePath("/admin");
  return { path: data.path, ready: !!data.ready, clientId: data.clientId };
}
export async function saveProject(
  form: FormData,
  editing: boolean,
): Promise<Result> {
  const { db } = await member(true);
  const field = (name: string, max = 250) =>
    String(form.get(name) ?? "")
      .trim()
      .slice(0, max);
  const id = field("id"),
    clientId = field("clientId"),
    title = field("title", 160),
    status = field("status");
  if (!title || !clientId || !(statuses as readonly string[]).includes(status))
    return { error: "Enter a title, client, and project status." };
  const files = field("files", 2000),
    invoice = field("invoice", 2000),
    thumbnail = field("thumbnail", 2000);
  if ([files, invoice, thumbnail].some((value) => value && !webLink(value)))
    return { error: "Enter a complete http or https link." };
  const values = {
    title,
    status,
    description: field("description", 4000) || null,
    nas_link: files || null,
    invoice_link: invoice || null,
    thumbnail_url: thumbnail || null,
  };
  const result = editing
    ? await db
        .from("projects")
        .update(values)
        .eq("id", id)
        .eq("client_id", clientId)
        .select("id")
        .single()
    : await db.from("projects").insert({ ...values, id, client_id: clientId });
  if (result.error && !(!editing && result.error.code === "23505"))
    return { error: "Your changes couldn’t be saved. Please try again." };
  revalidatePath("/admin");
  revalidatePath("/portal");
  return { ok: true };
}
