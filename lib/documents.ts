export const documentBucket = "project-documents";
export const documentByteLimit = 10_000_000;
export const documentFields =
  "id,project_id,project_title,title,pdf_hash,signer_url,consent_text,created_at,withdrawn_at,signed_at,recorded_by,recorded_email,typed_name";

export type ProjectDocument = {
  id: string;
  project_id: string;
  project_title: string;
  title: string;
  pdf_hash: string | null;
  signer_url: string | null;
  consent_text: string | null;
  created_at: string;
  withdrawn_at: string | null;
  signed_at: string | null;
  recorded_by: string | null;
  recorded_email: string | null;
  typed_name: string | null;
};
export type DocumentResult<T> =
  { ok: true; value: T } | { ok: false; message: string };

export const validDocumentId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
export const documentPath = (project: string, id: string) =>
  project + "/" + id + ".pdf";
export const documentHref = (id: string) => "/portal/documents/" + id;

export function signingLink(input: string) {
  if (
    !/^https:\/\//i.test(input) ||
    /[\s\\]/u.test(input) ||
    input.length > 2000
  )
    return null;
  try {
    const url = new URL(input);
    if (
      url.username ||
      url.password ||
      !url.hostname.includes(".") ||
      url.href.length > 2000
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function documentStatus(doc: ProjectDocument) {
  if (doc.withdrawn_at) return "Withdrawn";
  if (doc.signed_at) return doc.signer_url ? "Recorded as signed" : "Signed";
  return "Awaiting signature";
}
export const documentTime = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/New_York",
  }).format(new Date(date)) + " Eastern";

export function signingReceipt(doc: ProjectDocument) {
  if (!doc.pdf_hash || !doc.signed_at || !doc.typed_name || !doc.consent_text)
    return null;
  return [
    "STUDIO J PRODUCTIONS",
    "Electronic signature receipt",
    "",
    "Project: " + doc.project_title,
    "Document: " + doc.title,
    "Document ID: " + doc.id,
    "",
    "Signed by: " + doc.typed_name,
    "Signed-in email: " + doc.recorded_email,
    "Account ID: " + doc.recorded_by,
    "Signed: " + new Date(doc.signed_at).toISOString() + " (UTC)",
    "",
    "Consent accepted:",
    doc.consent_text,
    "",
    "SHA-256 of the original PDF:",
    doc.pdf_hash,
    "",
    "Keep this receipt together with the original PDF.",
    "",
  ].join("\n");
}
