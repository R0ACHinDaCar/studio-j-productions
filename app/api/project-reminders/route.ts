import { createClient } from "@supabase/supabase-js";
import { htmlEscape } from "@/lib/client-event";
import { formatDate } from "@/lib/project-dates";
import { origin } from "@/lib/studio";

export async function POST(request: Request) {
  // Ignore all user-supplied content. Only the database can issue a delivery
  // ticket, and only the studio's server configuration chooses an addressee.
  const ticket = /^Bearer ([0-9a-f]{64})$/.exec(
    request.headers.get("authorization") || "",
  )?.[1];
  if (!ticket) return new Response(null, { status: 401 });

  const recipient = process.env.NOTIFICATION_EMAIL;
  const apiKey = process.env.RESEND_API_KEY;
  const worker = process.env.STUDIO_REMINDER_WORKER_KEY;
  if (!recipient || !apiKey || !worker)
    return new Response(null, { status: 503 });

  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: reminder, error } = await db.rpc(
    "studio_process_deadline_reminder",
    {
      p_ticket: ticket,
      p_worker: worker,
      p_accepted: null,
    },
  );
  if (error) return new Response(null, { status: 503 });
  if (!reminder) return new Response(null, { status: 403 });

  const title = String(reminder.title).replace(/[\r\n]+/g, " ");
  const date = formatDate(reminder.dueDate);
  const href =
    origin + "/admin?project=" + encodeURIComponent(reminder.projectId);
  const subject = "Project due " + date + " · " + title;
  const line =
    "The projected completion date for “" + title + "” is " + date + ".";
  const email = {
    from: "Studio J Productions <noreply@studiojproductions.net>",
    to: [recipient],
    subject,
    text: line + "\n\nOpen project in Studio Desk\n" + href,
    html: `<!doctype html><html lang="en"><head><title>${htmlEscape(subject)}</title></head><body style="margin:0;padding:32px 16px;background:#f5f3ed;color:#22231f;font:16px/1.5 Arial,Helvetica,sans-serif"><div style="margin:auto;max-width:480px;padding:30px;background:#fffdf7;border:1px solid #dedbd1;border-radius:18px"><p style="margin:0 0 26px;font-size:14px">Studio J Productions · Studio Desk</p><h1 style="margin:0 0 15px;font:normal 32px/1.15 Georgia,serif">An upcoming deadline.</h1><p>${htmlEscape(line)}</p><p style="margin:24px 0 0"><a href="${htmlEscape(href)}" style="display:inline-block;padding:11px 19px;border-radius:24px;background:#22231f;color:#fffdf7;text-decoration:none">Open project in Studio Desk</a></p></div></body></html>`,
  };

  let delivery: Response;
  try {
    delivery = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "Idempotency-Key":
          "studio-deadline-" + reminder.projectId + "-" + reminder.dueDate,
      },
      body: JSON.stringify(email),
    });
  } catch {
    return new Response(null, { status: 503 });
  }
  if (!delivery.ok && ![400, 401, 403, 422, 429].includes(delivery.status))
    return new Response(null, { status: 503 });

  const { data: recorded, error: finishError } = await db.rpc(
    "studio_process_deadline_reminder",
    { p_ticket: ticket, p_worker: worker, p_accepted: delivery.ok },
  );
  return new Response(null, {
    status: delivery.ok && recorded && !finishError ? 204 : 503,
  });
}
