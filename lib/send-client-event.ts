import type { database } from "@/lib/session";
import { canRetry, composeEvent, type EventDetails } from "@/lib/client-event";

type Database = Awaited<ReturnType<typeof database>>;
export const eventFields =
  "id,kind,title,project_status,client_name,recipient,has_account,collection_url,state,attempted_at,client_id";

// A saved event survives a server restart. Concurrent sends use the same provider key.
export async function deliverClientEvent(db: Database, id: string) {
  const events = db.from("studio_client_events");
  const { data } = await events.select(eventFields).eq("id", id).maybeSingle();
  const event = data as EventDetails | null;
  if (!event?.recipient || !canRetry(event)) return;
  if (event.state !== "sending") {
    const claim = await events
      .update({ state: "sending", attempted_at: new Date().toISOString() })
      .eq("id", id)
      .eq("state", event.state)
      .select("id")
      .maybeSingle();
    if (!claim.data) return;
  }
  if (!process.env.RESEND_API_KEY) {
    await events
      .update({ state: "failed" })
      .eq("id", id)
      .eq("state", "sending");
    return;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "studio-event-" + id,
      },
      body: JSON.stringify(composeEvent(event).email),
    });
    if (response.ok) {
      await events.update({ state: "sent" }).eq("id", id);
    } else if ([400, 401, 403, 422, 429].includes(response.status)) {
      await events
        .update({ state: "failed" })
        .eq("id", id)
        .eq("state", "sending");
    }
    // A timeout, conflict or 5xx might have happened after acceptance. Keep the
    // original attempt time and idempotency key for a safe retry within 24 hours.
  } catch {
    // An unconfirmed delivery remains visible in the desk after navigation.
  }
}
