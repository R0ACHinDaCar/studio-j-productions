"use server";
import { cookies } from "next/headers";
import { member } from "@/lib/session";
import { guestCookie, guestRequest, validShare } from "@/lib/guest";
import {
  proofBucket,
  proofPath,
  validProofId,
  type Proof,
  type ProofNote,
  type ProofTarget,
  type ProofResult,
} from "@/lib/proofs";

const unavailable = "Couldn’t open the proof. Please try again.";
const changed = "This proof has changed. Reload it before continuing.";
const fail = (message: string) => ({ ok: false as const, message });
async function withShare(token: string, body: object) {
  const session =
    validShare(token) && (await cookies()).get(guestCookie(token))?.value;
  if (!session)
    return { status: 403, data: { error: "Unlock your project again." } };
  return guestRequest({ ...body, token, session });
}

export async function readProof(
  target: ProofTarget,
): Promise<ProofResult<Proof | null>> {
  if (target.guestToken) {
    const { status, data } = await withShare(target.guestToken, {
      action: "proof",
    });
    return status === 200
      ? { ok: true, value: data.proof }
      : fail(data.error || unavailable);
  }
  if (!validProofId(target.projectId)) return fail(unavailable);
  const { db } = await member();
  const { data: v, error } = await db
    .from("studio_proof_versions")
    .select("id,duration_ms")
    .eq("project_id", target.projectId)
    .is("retired_at", null)
    .maybeSingle();
  if (error) return fail(unavailable);
  if (!v) return { ok: true, value: null };
  const [signed, notes] = await Promise.all([
    db.storage
      .from(proofBucket)
      .createSignedUrl(proofPath(target.projectId, v.id), 1800),
    db
      .from("studio_proof_notes")
      .select("id,atMs:at_ms,body")
      .eq("proof_id", v.id)
      .order("at_ms")
      .order("created_at"),
  ]);
  if (!signed.data || !notes.data || signed.error || notes.error)
    return fail(unavailable);
  return {
    ok: true,
    value: {
      version: v.id,
      durationMs: v.duration_ms,
      url: signed.data.signedUrl,
      notes: notes.data as ProofNote[],
    },
  };
}

export async function writeProofNote(
  target: ProofTarget,
  version: string,
  note: ProofNote,
): Promise<ProofResult<true>> {
  if (
    !validProofId(version) ||
    !validProofId(note?.id) ||
    !Number.isInteger(note.atMs) ||
    note.atMs < 0 ||
    typeof note.body !== "string" ||
    !note.body.trim() ||
    note.body.length > 1000
  )
    return fail("Enter a note of 1–1,000 characters.");
  const body = note.body.trim();
  if (target.guestToken) {
    const { status, data } = await withShare(target.guestToken, {
      action: "proof-note",
      version,
      id: note.id,
      atMs: note.atMs,
      body,
    });
    return status === 200 && data.saved
      ? { ok: true, value: true }
      : fail(data.error || changed);
  }
  if (!validProofId(target.projectId)) return fail(changed);
  const { db } = await member();
  const { data: v } = await db
    .from("studio_proof_versions")
    .select("duration_ms")
    .eq("id", version)
    .eq("project_id", target.projectId)
    .is("retired_at", null)
    .maybeSingle();
  if (!v || note.atMs > v.duration_ms) return fail(changed);
  const { error } = await db
    .from("studio_proof_notes")
    .insert({ id: note.id, proof_id: version, at_ms: note.atMs, body });
  if (error?.code === "23505") {
    const { data: existing } = await db
      .from("studio_proof_notes")
      .select("id")
      .eq("id", note.id)
      .eq("proof_id", version)
      .eq("at_ms", note.atMs)
      .eq("body", body)
      .maybeSingle();
    if (existing) return { ok: true, value: true };
  }
  return error
    ? fail("Couldn’t save your note. Reload the proof and try again.")
    : { ok: true, value: true };
}

export async function beginProofUpload(
  project: string,
): Promise<ProofResult<{ version: string; signedUrl: string }>> {
  const { db } = await member(true);
  if (!validProofId(project)) return fail("Choose a project.");
  const { data } = await db
    .from("projects")
    .select("id")
    .eq("id", project)
    .maybeSingle();
  if (!data) return fail("Choose a project.");
  const bucket = db.storage.from(proofBucket);
  // Recover storage after interrupted uploads. RLS only allows deleting unattached media.
  const { data: objects } = await bucket.list(project, {
    limit: 100,
    sortBy: { column: "created_at", order: "asc" },
  });
  if (objects?.length) {
    const { data: current, error } = await db
      .from("studio_proof_versions")
      .select("id")
      .eq("project_id", project)
      .is("retired_at", null)
      .maybeSingle();
    const cutoff = Date.now() - 3 * 3600000;
    const orphaned = objects
      .filter(
        (o) =>
          o.name !== current?.id + ".mp4" &&
          o.created_at &&
          Date.parse(o.created_at) < cutoff,
      )
      .map((o) => project + "/" + o.name);
    if (!error && orphaned.length) await bucket.remove(orphaned);
  }
  const version = crypto.randomUUID();
  const signed = await bucket.createSignedUploadUrl(
    proofPath(project, version),
  );
  return signed.data
    ? { ok: true, value: { version, signedUrl: signed.data.signedUrl } }
    : fail("Couldn’t start the upload. Please try again.");
}

export async function publishProof(
  project: string,
  previous: string | null,
  version: string | null,
  durationMs: number | null,
): Promise<ProofResult<true>> {
  const { db } = await member(true);
  if (
    !validProofId(project) ||
    (previous !== null && !validProofId(previous)) ||
    (version !== null &&
      (!validProofId(version) ||
        !Number.isInteger(durationMs) ||
        durationMs! < 1 ||
        durationMs! > 21600000))
  )
    return fail("Choose a playable MP4.");
  const { data, error } = await db.rpc("studio_publish_proof", {
    p_project: project,
    p_previous: previous,
    p_version: version,
    p_duration: durationMs,
  });
  const bucket = db.storage.from(proofBucket);
  if (error)
    return fail(
      "Couldn’t publish the proof. Reload the project to check its status.",
    );
  if (!data) {
    if (version) await bucket.remove([proofPath(project, version)]);
    return fail(changed);
  }
  if (previous && previous !== version)
    await bucket.remove([proofPath(project, previous)]);
  return { ok: true, value: true };
}

export async function archivedProofNotes(
  project: string,
): Promise<ProofResult<{ created: string; notes: ProofNote[] }[]>> {
  const { db } = await member(true);
  if (!validProofId(project)) return fail(unavailable);
  const { data, error } = await db
    .from("studio_proof_versions")
    .select("created_at,studio_proof_notes(id,atMs:at_ms,body)")
    .eq("project_id", project)
    .not("retired_at", "is", null)
    .order("created_at", { ascending: false });
  return error
    ? fail(unavailable)
    : {
        ok: true,
        value: (data || [])
          .filter((v) => v.studio_proof_notes.length)
          .map((v) => ({
            created: v.created_at,
            notes: v.studio_proof_notes.sort((a, b) => a.atMs - b.atMs),
          })),
      };
}
