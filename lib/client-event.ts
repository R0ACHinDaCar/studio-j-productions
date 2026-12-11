import { origin, studioEmail } from "@/lib/studio";

export type EventKind = "project" | "status" | "files";
export type DeliveryState =
  "queued" | "sending" | "failed" | "sent" | "no_email";
export type EventDetails = {
  id: string;
  kind: EventKind;
  title: string;
  project_status: string;
  client_name: string;
  recipient: string | null;
  has_account: boolean;
  collection_url: string | null;
  state: DeliveryState;
  attempted_at: string | null;
  client_id: string;
};
export type OutstandingEvent = {
  id: string;
  project_id: string;
  kind: EventKind;
};
export type Followup = {
  id: string;
  state: DeliveryState;
  email: string | null;
  phone: string | null;
  message: string;
  retry: boolean;
};
export const eventLabels: Record<EventKind, string> = {
  project: "New project",
  status: "Status update",
  files: "File request",
};

export function collectionLink(input: string) {
  try {
    const url = new URL(input.trim());
    const id = url.searchParams.get("id");
    if (
      url.origin !== "https://ug.link" ||
      url.username ||
      url.password ||
      !/^\/[A-Za-z0-9_-]+\/filemgr\/collect-invite\/?$/.test(url.pathname) ||
      !id ||
      !/^[a-zA-Z0-9_-]{8,128}$/.test(id)
    )
      return null;
    return url.origin + url.pathname.replace(/\/?$/, "/") + "?id=" + id;
  } catch {
    return null;
  }
}

export const htmlEscape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

export function composeEvent(event: EventDetails) {
  const first = event.client_name.trim().split(/\s+/)[0];
  const greeting = first ? "Hi " + first + "," : "Hi there,";
  const href =
    event.kind === "files"
      ? collectionLink(event.collection_url || "")
      : event.has_account
        ? origin + "/portal"
        : null;
  const label =
    event.kind === "files" ? "Upload your files" : "Open your studio";
  const heading = {
    project: "Your project is in.",
    status: "A project update.",
    files: "A few files from you.",
  }[event.kind];
  const body =
    event.kind === "project"
      ? event.has_account
        ? "I’ve added “" +
          event.title +
          "” to your personal studio. You can follow its progress there."
        : "I’ve set up your project, “" + event.title + "”."
      : event.kind === "status"
        ? "The status of “" +
          event.title +
          "” is now " +
          event.project_status +
          "."
        : "Please send me the files for “" +
          event.title +
          "” using your upload link.";
  const subject =
    eventLabels[event.kind] + " · " + event.title.replace(/[\r\n]/g, " ");
  const message =
    greeting + " it’s Jake from Studio J. " + body + (href ? " " + href : "");
  const text = [
    greeting,
    body,
    href && label + "\n" + href,
    "Jake\nStudio J Productions",
  ]
    .filter(Boolean)
    .join("\n\n");
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f6f4ed;color:#24251f;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#fffdf7;border:1px solid #ddd9cc;border-radius:18px"><tr><td style="padding:30px"><p style="font-size:14px;letter-spacing:.03em;margin:0 0 34px">Studio J Productions</p><h1 style="font-family:Georgia,serif;font-weight:normal;font-size:35px;line-height:1.1;margin:0 0 24px">${heading}</h1><p>${htmlEscape(greeting)}</p><p style="line-height:1.55">${htmlEscape(body)}</p>${href ? `<p style="margin:26px 0"><a href="${htmlEscape(href)}" style="display:inline-block;padding:13px 21px;border-radius:24px;background:#24251f;color:#fffdf7;text-decoration:none">${label}</a></p>` : ""}<p style="line-height:1.5;margin:24px 0 0">Jake<br><span style="color:#64645b">Studio J Productions</span></p></td></tr></table></td></tr></table></body></html>`;
  return {
    message,
    email: {
      from: "Studio J Productions <noreply@studiojproductions.net>",
      to: [event.recipient!],
      reply_to: studioEmail,
      subject,
      text,
      html,
    },
  };
}

export function canRetry(event: Pick<EventDetails, "state" | "attempted_at">) {
  return (
    event.state === "queued" ||
    event.state === "failed" ||
    (event.state === "sending" &&
      !!event.attempted_at &&
      Date.now() - Date.parse(event.attempted_at) < 23 * 3600_000)
  );
}
