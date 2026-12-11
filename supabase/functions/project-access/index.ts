import { createClient } from "npm:@supabase/supabase-js@2.110.0";
import { deliveryUrl } from "./delivery-url.ts";
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);
const reply = (status: number, body: object) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const owner = "sjake7082@gmail.com";

Deno.serve(async (request) => {
  if (request.method !== "POST") return reply(405, { error: "Use POST." });
  try {
    const raw = await request.text();
    if (raw.length > 9000) return reply(400, { error: "Invalid request." });
    const input = JSON.parse(raw);
    if (!input || typeof input !== "object")
      return reply(400, { error: "Invalid request." });
    if (
      [
        "unlock",
        "read",
        "invoice",
        "cover",
        "lock",
        "proof",
        "proof-note",
      ].includes(input.action)
    ) {
      if (
        typeof input.token !== "string" ||
        !/^[a-f0-9]{48}$/.test(input.token)
      )
        return reply(403, { error: "Access denied." });
      if (input.action === "unlock") {
        if (
          typeof input.password !== "string" ||
          !input.password ||
          new TextEncoder().encode(input.password).length > 72
        )
          return reply(403, { error: "Access denied." });
        const { data, error } = await db.rpc("studio_unlock_share", {
          p_token: input.token,
          p_password: input.password,
        });
        if (error)
          return reply(503, {
            error: "The project is temporarily unavailable.",
          });
        if (data?.limited)
          return reply(429, { error: "Please try again in ten minutes." });
        if (!data?.session) return reply(403, { error: "Access denied." });
        return reply(200, { session: data.session });
      }
      if (
        typeof input.session !== "string" ||
        !/^[a-f0-9]{64}$/.test(input.session)
      )
        return reply(403, { error: "Access denied." });
      const session = { p_token: input.token, p_session: input.session };
      if (input.action === "proof" || input.action === "proof-note") {
        const adding = input.action === "proof-note";
        const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
        if (
          adding &&
          (!uuid.test(input.version) ||
            !uuid.test(input.id) ||
            !Number.isInteger(input.atMs) ||
            typeof input.body !== "string" ||
            !input.body.trim() ||
            input.body.length > 1000)
        )
          return reply(400, { error: "Check your note and try again." });
        const { data, error } = await db.rpc("studio_guest_proof", {
          ...session,
          ...(adding
            ? {
                p_version: input.version,
                p_note_id: input.id,
                p_at: input.atMs,
                p_body: input.body,
              }
            : {}),
        });
        if (error)
          return reply(503, { error: "Proof temporarily unavailable." });
        if (!data) return reply(403, { error: "Unlock the project again." });
        if (adding)
          return data.saved
            ? reply(200, { saved: true })
            : reply(409, {
                error: "The proof changed. Refresh it before adding your note.",
              });
        if (!data.proof) return reply(200, { proof: null });
        const { path, ...proof } = data.proof;
        const signed = await db.storage
          .from("project-proofs")
          .createSignedUrl(path, 1800);
        if (!signed.data)
          return reply(503, { error: "Proof temporarily unavailable." });
        return reply(200, { proof: { ...proof, url: signed.data.signedUrl } });
      }
      if (input.action === "invoice" || input.action === "cover") {
        const cover = input.action === "cover";
        const unavailable = cover
          ? "Cover temporarily unavailable."
          : "Invoice temporarily unavailable.";
        const { data: path, error } = await db.rpc(
          cover ? "studio_cover_for_share" : "studio_invoice_for_share",
          session,
        );
        if (error) return reply(503, { error: unavailable });
        if (!path) return reply(403, { error: "Access denied." });
        const { data, error: signingError } = await db.storage
          .from(cover ? "project-covers" : "project-invoices")
          .createSignedUrl(path, 60);
        if (signingError || !data?.signedUrl)
          return reply(503, { error: unavailable });
        return reply(200, { url: data.signedUrl });
      }
      const { data, error } = await db.rpc(
        input.action === "read" ? "studio_read_share" : "studio_lock_share",
        session,
      );
      if (error)
        return reply(503, { error: "The project is temporarily unavailable." });
      if (input.action === "read" && !data)
        return reply(403, { error: "Access denied." });
      return reply(
        200,
        input.action === "read" ? { project: data } : { locked: true },
      );
    }
    if (!["inspect", "set", "disable"].includes(input.action))
      return reply(400, { error: "Unknown operation." });
    const bearer = request.headers.get("Authorization");
    if (!bearer?.startsWith("Bearer "))
      return reply(401, { error: "Sign in to the studio." });
    const {
      data: { user },
    } = await db.auth.getUser(bearer.slice(7));
    if (!user?.email_confirmed_at || user.email?.toLowerCase() !== owner)
      return reply(403, { error: "Studio access is required." });
    if (
      typeof input.projectId !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(input.projectId)
    )
      return reply(400, { error: "Invalid project." });
    if (input.action === "set") {
      if (
        typeof input.password !== "string" ||
        input.password.length < 10 ||
        new TextEncoder().encode(input.password).length > 72
      )
        return reply(400, {
          error:
            "Use at least 10 characters and at most 72 bytes for the password.",
        });
      if (input.contact != null) {
        if (
          typeof input.contact !== "string" ||
          !input.contact.trim() ||
          input.contact.length > 120 ||
          typeof input.title !== "string" ||
          !input.title.trim() ||
          input.title.length > 160
        )
          return reply(400, {
            error: "Enter a client name and project title.",
          });
        for (const field of ["files", "photos", "video"]) {
          const value = input[field];
          if (value == null || value === "") continue;
          const url = deliveryUrl(value);
          if (!url)
            return reply(400, {
              error:
                "Enter a complete http or https delivery link without a username or password.",
            });
          input[field] = url;
        }
      }
    }
    const creatingWithMedia =
      input.action === "set" &&
      input.contact != null &&
      (input.photos || input.video);
    const { data, error } = await db.rpc(
      creatingWithMedia ? "studio_create_media_share" : "studio_manage_share",
      {
        p_project: input.projectId,
        p_password: input.password ?? null,
        p_invoice: input.invoice === true,
        p_contact: input.contact ?? null,
        p_title: input.title ?? null,
        p_files: input.files || null,
        ...(creatingWithMedia
          ? { p_photos: input.photos || null, p_video: input.video || null }
          : { p_action: input.action }),
      },
    );
    if (error)
      return reply(503, {
        error: "Couldn’t update project sharing. Please try again.",
      });
    return reply(200, data);
  } catch {
    return reply(400, { error: "Couldn’t process this request." });
  }
});
