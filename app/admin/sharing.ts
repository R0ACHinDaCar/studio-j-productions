"use server";
import { member } from "@/lib/session";
import { revalidatePath } from "next/cache";
export type ShareInput = {
  action: "inspect" | "set" | "disable";
  projectId: string;
  password?: string;
  invoice?: boolean;
  contact?: string;
  title?: string;
  files?: string;
  photos?: string;
  video?: string;
};
export type ShareResult = {
  token?: string | null;
  clientId?: string;
  invoice?: boolean;
  disabled?: boolean;
  error?: string;
};
export async function shareSettings(input: ShareInput): Promise<ShareResult> {
  const { db } = await member(true);
  if (!["inspect", "set", "disable"].includes(input.action))
    return { error: "Unknown sharing operation." };
  const { data, error } = await db.functions.invoke("project-access", {
    body: input,
  });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    return {
      error:
        detail?.error || "Couldn’t reach project sharing. Please try again.",
    };
  }
  if (input.action !== "inspect") revalidatePath("/admin");
  return {
    token: data?.token,
    invoice: data?.invoice,
    clientId: data?.clientId,
    disabled: data?.disabled,
  };
}
