"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { member } from "@/lib/session";
import {
  documentBucket,
  documentByteLimit,
  documentFields,
  documentHref,
  documentPath,
  signingLink,
  validDocumentId,
  type DocumentResult,
  type ProjectDocument,
} from "@/lib/documents";

const fail = (message: string) => ({ ok: false as const, message });
const unavailable =
  "This document is unavailable. Reopen your project and try again.";
const validTitle = (value: unknown): value is string =>
  typeof value === "string" &&
  value.trim().length >= 1 &&
  value.trim().length <= 150 &&
  !/[\x00-\x1f\x7f]/.test(value);
type Database = Awaited<ReturnType<typeof member>>["db"];

export async function listDocuments(
  project: string,
): Promise<DocumentResult<ProjectDocument[]>> {
  const { db } = await member();
  if (!validDocumentId(project)) return fail(unavailable);
  const { data, error } = await db
    .from("studio_project_documents")
    .select(documentFields)
    .eq("project_id", project)
    .order("created_at", { ascending: false });
  return error || !data
    ? fail("Couldn’t load project documents.")
    : { ok: true, value: data };
}

export async function beginDocumentUpload(
  project: string,
  client: string,
  id: string,
): Promise<DocumentResult<string | null>> {
  const { db } = await member(true);
  if (![project, client, id].every(validDocumentId)) return fail(unavailable);
  const { data } = await db
    .from("projects")
    .select("id")
    .eq("id", project)
    .eq("client_id", client)
    .maybeSingle();
  if (!data) return fail(unavailable);
  const bucket = db.storage.from(documentBucket);
  const path = documentPath(project, id);
  const { data: upload, error } = await bucket.createSignedUploadUrl(path, {
    upsert: false,
  });
  if (upload && !error) return { ok: true, value: upload.signedUrl };
  // A previous attempt may have stored these bytes before its response was lost.
  const existing = await bucket.exists(path);
  return existing.data
    ? { ok: true, value: null }
    : fail("Couldn’t start the PDF upload.");
}

async function digestPdf(db: Database, project: string, id: string) {
  const file = await db.storage
    .from(documentBucket)
    .download(documentPath(project, id));
  if (file.error || !file.data) return undefined;
  if (file.data.size === 0 || file.data.size > documentByteLimit) return null;
  const bytes = Buffer.from(await file.data.arrayBuffer());
  if (
    bytes.subarray(0, 5).toString("ascii") !== "%PDF-" ||
    !bytes.subarray(-4096).includes(Buffer.from("%%EOF"))
  )
    return null;
  return createHash("sha256").update(bytes).digest("hex");
}

export async function publishDocument(input: {
  project: string;
  client: string;
  id: string;
  title: string;
  url?: string;
}): Promise<DocumentResult<true>> {
  const { db } = await member(true);
  if (
    !input ||
    ![input.project, input.client, input.id].every(validDocumentId) ||
    !validTitle(input.title)
  )
    return fail("Enter a document title of up to 150 characters.");
  const url =
    typeof input.url === "string" ? signingLink(input.url.trim()) : null;
  if (input.url !== undefined && !url)
    return fail("Enter the provider’s complete HTTPS signing link.");
  const hash = url ? null : await digestPdf(db, input.project, input.id);
  if (hash === undefined)
    return fail(
      "Couldn’t read the uploaded PDF. Retry to finish adding this document.",
    );
  if (!url && hash === null) {
    await db.storage
      .from(documentBucket)
      .remove([documentPath(input.project, input.id)]);
    return fail("Choose a complete PDF up to 10 MB and upload it again.");
  }
  const { data, error } = await db.rpc("studio_publish_document", {
    p_id: input.id,
    p_project: input.project,
    p_client: input.client,
    p_title: input.title.trim(),
    p_hash: hash,
    p_url: url,
  });
  if (error || !data)
    return fail(
      "Couldn’t attach this document. Refresh the project and try again.",
    );
  return { ok: true, value: true };
}

export async function signDocument(
  id: string,
  hash: string,
  name: string,
  consent: string,
): Promise<DocumentResult<true>> {
  const { db } = await member();
  if (
    !validDocumentId(id) ||
    typeof hash !== "string" ||
    !/^[0-9a-f]{64}$/.test(hash) ||
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 120 ||
    /[\x00-\x1f\x7f]/.test(name) ||
    typeof consent !== "string" ||
    !consent ||
    consent.length > 500
  )
    return fail("Enter your full name and confirm your consent to sign.");
  const { data: doc } = await db
    .from("studio_project_documents")
    .select("project_id,pdf_hash,consent_text")
    .eq("id", id)
    .is("withdrawn_at", null)
    .maybeSingle();
  if (
    !doc ||
    doc.pdf_hash !== hash ||
    doc.consent_text !== consent ||
    (await digestPdf(db, doc.project_id, id)) !== hash
  )
    return fail(
      "The PDF or signing request changed. Reopen the document before signing.",
    );
  const { data, error } = await db.rpc("studio_sign_document", {
    p_id: id,
    p_hash: hash,
    p_name: name.trim(),
    p_consent: consent,
  });
  if (error || !data)
    return fail(
      "Couldn’t record this signature. Reload the document to check its status.",
    );
  revalidatePath(documentHref(id));
  return { ok: true, value: true };
}

export async function manageDocument(
  id: string,
  action: "withdraw" | "external-complete",
): Promise<DocumentResult<true>> {
  const { db } = await member(true);
  if (
    !validDocumentId(id) ||
    !["withdraw", "external-complete"].includes(action)
  )
    return fail(unavailable);
  const { data, error } = await db.rpc("studio_manage_document", {
    p_id: id,
    p_action: action,
  });
  if (error || !data)
    return fail("The document changed. Refresh its status before continuing.");
  revalidatePath(documentHref(id));
  return { ok: true, value: true };
}
