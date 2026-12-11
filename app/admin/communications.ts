"use server";
import { revalidatePath } from "next/cache";
import { member } from "@/lib/session";
import {
  canRetry,
  collectionLink,
  composeEvent,
  type EventDetails,
  type Followup,
} from "@/lib/client-event";
import { deliverClientEvent, eventFields } from "@/lib/send-client-event";

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export async function requestProjectFiles(
  projectId: string,
  rawLink: string,
  eventId: string,
) {
  const { db } = await member(true);
  const url = collectionLink(rawLink);
  if (!url || !uuid.test(eventId) || !uuid.test(projectId))
    return {
      error: "Paste the UGREEN Collect Files invitation for this project.",
    };
  const result = await db.rpc("studio_request_files", {
    p_project: projectId,
    p_url: url,
    p_event: eventId,
  });
  if (result.error)
    return { error: "Couldn’t save this file request. Try again." };
  await deliverClientEvent(db, eventId).catch(() => {});
  revalidatePath("/admin");
  revalidatePath("/portal");
  return { ok: true };
}

export async function clientFollowup(
  id: string,
  retry = false,
): Promise<{ data?: Followup; error?: string }> {
  const { db } = await member(true);
  if (!uuid.test(id)) return { error: "Invalid notification." };
  if (retry) {
    await deliverClientEvent(db, id).catch(() => {});
    revalidatePath("/admin");
  }
  const { data } = await db
    .from("studio_client_events")
    .select(eventFields)
    .eq("id", id)
    .maybeSingle();
  if (!data)
    return {
      error: "Couldn’t read the notification. Open it again from the project.",
    };
  const event = data as EventDetails;
  const { data: client } = await db
    .from("clients")
    .select("phone")
    .eq("id", event.client_id)
    .maybeSingle();
  return {
    data: {
      id,
      state: event.state,
      email: event.recipient,
      phone: client?.phone || null,
      message: composeEvent(event).message,
      retry: canRetry(event),
    },
  };
}

export async function saveContactPhone(
  kind: "client" | "inquiry",
  id: string,
  value: string,
) {
  const { db } = await member(true);
  const phone = value.trim();
  if (
    !uuid.test(id) ||
    (kind !== "client" && kind !== "inquiry") ||
    phone.length > 40 ||
    (phone &&
      !/^[+\d][\d ()+.x#-]{2,39}$/i.test(phone) &&
      !/^\([\d ()+.x#-]{3,39}$/i.test(phone))
  )
    return { error: "Enter a phone number with its area or country code." };
  const result = await db
    .from(kind === "client" ? "clients" : "leads")
    .update({ phone: phone || null })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (!result.data)
    return { error: "Couldn’t save this phone number. Try again." };
  revalidatePath("/admin");
  return { ok: true };
}
