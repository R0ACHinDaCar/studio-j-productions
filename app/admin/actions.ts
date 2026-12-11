"use server";
import { coverBucket, maxCoverBytes, coverPathPattern } from "@/lib/cover";
import { validCoverJpeg } from "@/lib/cover-upload";
import { deliveryUrl } from "@/lib/delivery";
import { revalidatePath } from "next/cache";
import { deliverClientEvent } from "@/lib/send-client-event";
import { member } from "@/lib/session";
import { statuses, webLink, type Result } from "@/lib/studio";
import { todayInStudio, validDate } from "@/lib/project-dates";
import { parseAmountDue, maxInvoiceBytes } from "@/lib/invoice-input";

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export async function issueLink(
  name: string,
  email: string,
  recovery: boolean,
  clientId?: string,
  phone?: string,
): Promise<{
  error?: string;
  path?: string;
  ready?: boolean;
  contactWarning?: string;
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
  let contactWarning: string | undefined;
  if (!recovery && phone?.trim()) {
    const contact = await db
      .from("clients")
      .update({ phone: phone.trim().slice(0, 40) })
      .eq("id", data.clientId)
      .is("phone", null);
    if (contact.error)
      contactWarning =
        "The setup link is ready. Save the phone number under Clients.";
  }
  revalidatePath("/admin");
  return {
    contactWarning,
    path: data.path,
    ready: !!data.ready,
    clientId: data.clientId,
  };
}
export async function saveProject(
  form: FormData,
  editing: boolean,
): Promise<Result & { followupId?: string }> {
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
  if (!uuid.test(id) || !uuid.test(clientId))
    return { error: "Reopen the project editor and try again." };
  const previousStatus = field("previousStatus");
  const changeStatus = !editing || !previousStatus || previousStatus !== status;
  const noticeId = field("noticeId");
  if (noticeId && !uuid.test(noticeId))
    return { error: "Reopen this editor and try again." };
  let createNotice = Boolean(noticeId && changeStatus);
  const files = String(form.get("files") ?? "").trim(),
    photos = String(form.get("photos") ?? "").trim(),
    video = String(form.get("video") ?? "").trim(),
    invoice = field("invoice", 2000),
    thumbnail = field("thumbnail", 2000);
  if ([photos, video, files].some((link) => link && !deliveryUrl(link)))
    return {
      error:
        "Enter a complete http or https delivery link without a username or password (up to 2,000 characters).",
    };
  if ([invoice, thumbnail].some((value) => value && !webLink(value)))
    return { error: "Enter a complete http or https link." };
  const amount = parseAmountDue(form.get("amountDue"));
  const previousAmount = parseAmountDue(form.get("previousAmountDue"));
  if (form.has("amountDue") && amount === undefined)
    return {
      error:
        "Enter a USD amount from 0 to 999,999,999.99 with up to two decimal places.",
    };
  const changeAmount = amount !== undefined && amount !== previousAmount;

  const completionDate = field("completionDate");
  const paidOn = field("paidOn");
  if (completionDate && !validDate(completionDate))
    return { error: "Enter a valid projected completion date." };
  if (
    form.has("paidOn") &&
    (!editing || (paidOn && (!validDate(paidOn) || paidOn > todayInStudio())))
  )
    return { error: "Choose a payment date on or before today." };
  if (
    editing &&
    ((form.has("completionDate") && !form.has("previous_completionDate")) ||
      (form.has("paidOn") && !form.has("previous_paidOn")))
  )
    return { error: "Reopen the editor to update the project dates." };
  if (form.has("paidOn") && changeAmount && amount !== 0)
    return {
      error:
        "Save the new balance to reopen this invoice before editing payment details.",
    };

  const upload = form.get("invoicePdf");
  if (typeof upload === "string" && upload)
    return { error: "Choose an invoice PDF to upload." };
  const pdf =
    upload instanceof Blob && (upload.name || upload.size) ? upload : null;
  const removePdf = form.has("removeInvoicePdf");
  if (pdf && removePdf)
    return {
      error: "Choose either a replacement PDF or removal of the current PDF.",
    };
  const changePdf = Boolean(pdf || removePdf);
  const previousPath = field("previousInvoicePath") || null;
  if (editing && changePdf && !form.has("previousInvoicePath"))
    return { error: "Reopen the project editor to update its invoice." };

  const cover = form.get("coverPhoto");
  const removingCover = form.has("removeCover");
  const changeCover = !!cover || removingCover;
  const previousCover = field("previousCoverPath", 200) || null;
  const previousThumbnail = field("previousThumbnail", 2000) || null;
  if (
    editing &&
    changeCover &&
    (!form.has("previousCoverPath") || !form.has("previousThumbnail"))
  )
    return { error: "Reopen the project editor to update its cover." };
  if (
    previousCover &&
    (!coverPathPattern.test(previousCover) ||
      !previousCover.startsWith(id + "/"))
  )
    return { error: "Reopen the project editor to update its cover." };
  let coverBytes: Buffer | undefined;
  let coverPath: string | undefined;
  if (cover) {
    if (
      removingCover ||
      !(cover instanceof Blob) ||
      cover.type !== "image/jpeg" ||
      cover.size > maxCoverBytes
    )
      return {
        error: "Choose the cover photo again and wait for its preview.",
      };
    coverBytes = Buffer.from(await cover.arrayBuffer());
    if (!validCoverJpeg(coverBytes))
      return {
        error: "This photo couldn’t be read. Choose a JPG, PNG or WebP.",
      };
  }
  const invoices = db.storage.from("project-invoices");
  let pdfBytes: Buffer | undefined;
  let uploadedPath: string | undefined;
  if (pdf) {
    if (pdf.size > maxInvoiceBytes)
      return { error: "Choose a PDF that is 3 MB or smaller." };
    pdfBytes = Buffer.from(await pdf.arrayBuffer());
    if (
      !/^%PDF-\d\.\d/.test(pdfBytes.toString("latin1", 0, 8)) ||
      !pdfBytes.subarray(-4096).includes("%%EOF")
    )
      return {
        error:
          "This file couldn’t be read as a PDF. Choose the original invoice PDF.",
      };
    uploadedPath = id + "/" + crypto.randomUUID() + ".pdf";
    const { error } = await invoices.upload(uploadedPath, pdfBytes, {
      contentType: "application/pdf",
      cacheControl: "0",
      upsert: false,
    });
    if (error)
      return { error: "The PDF couldn’t be uploaded. Please try again." };
  }

  const covers = changeCover ? db.storage.from(coverBucket) : null;
  if (coverBytes && covers) {
    coverPath = id + "/" + crypto.randomUUID() + ".jpg";
    const { error } = await covers.upload(coverPath, coverBytes, {
      contentType: "image/jpeg",
      cacheControl: "0",
      upsert: false,
    });
    if (error) {
      if (uploadedPath) await invoices.remove([uploadedPath]);
      return { error: "The cover couldn’t be uploaded. Please try again." };
    }
  }

  const values = {
    title,
    ...(changeStatus && { status }),
    description: field("description", 4000) || null,
    ...(form.has("files") && { nas_link: deliveryUrl(files) }),
    ...(form.has("photos") && { photo_link: deliveryUrl(photos) }),
    ...(form.has("video") && { video_link: deliveryUrl(video) }),
    ...(form.has("invoice") && { invoice_link: invoice || null }),
    ...(changeCover
      ? { thumbnail_url: null }
      : form.has("thumbnail")
        ? { thumbnail_url: thumbnail || null }
        : {}),
    ...(form.has("completionDate") && {
      completion_date: completionDate || null,
    }),
    ...(form.has("paidOn") && { paid_on: paidOn || null }),
    ...(changeAmount && { amount_due_cents: amount }),
  };
  const payload = {
    ...values,
    ...(createNotice && { notice_operation_id: noticeId }),
    ...(changeCover && { cover_path: coverPath ?? null }),
    ...(changePdf && { invoice_path: uploadedPath ?? null }),
  };
  const projects = db.from("projects");
  let write = editing
    ? projects.update(payload).eq("id", id).eq("client_id", clientId)
    : projects.insert({ ...payload, id, client_id: clientId });
  // A stale editor must never detach a newer invoice or overwrite a revised balance.
  if (editing && changeStatus && previousStatus)
    write = write.eq("status", previousStatus);
  if (editing) {
    for (const [formKey, column] of [
      ["photos", "photo_link"],
      ["video", "video_link"],
      ["files", "nas_link"],
    ]) {
      if (!form.has(formKey) || !form.has("previous_" + formKey)) continue;
      const previous = field("previous_" + formKey, 2000);
      write = previous ? write.eq(column, previous) : write.is(column, null);
    }
  }
  if (editing && form.has("completionDate")) {
    const previous = field("previous_completionDate");
    write = previous
      ? write.eq("completion_date", previous)
      : write.is("completion_date", null);
  }
  if (form.has("paidOn")) {
    write = write.eq("invoice_paid", true);
    const previous = field("previous_paidOn");
    write = previous
      ? write.eq("paid_on", previous)
      : write.is("paid_on", null);
  }
  if (editing && changeCover) {
    write = previousCover
      ? write.eq("cover_path", previousCover)
      : write.is("cover_path", null);
    write = previousThumbnail
      ? write.eq("thumbnail_url", previousThumbnail)
      : write.is("thumbnail_url", null);
  }
  if (editing && changePdf)
    write = previousPath
      ? write.eq("invoice_path", previousPath)
      : write.is("invoice_path", null);
  if (editing && changeAmount) {
    // An older form predates explicit payment status and can only edit unpaid balances.
    write = write.eq(
      "invoice_paid",
      form.get("previousInvoicePaid") === "true",
    );
    if (previousAmount !== undefined)
      write =
        previousAmount === null
          ? write.is("amount_due_cents", null)
          : write.eq("amount_due_cents", previousAmount);
  }
  const result = await write.select("id").maybeSingle();
  let committed = !!result.data;
  if (!committed) {
    // A retry can see a duplicate ID, or a connection can drop after the write commits.
    const { data: saved } = await projects
      .select(
        "title,status,description,nas_link,photo_link,video_link,invoice_link,thumbnail_url,amount_due_cents,invoice_path,paid_on,completion_date,cover_path",
      )
      .eq("id", id)
      .eq("client_id", clientId)
      .maybeSingle();
    const keys = Object.keys(values) as (keyof typeof values)[];
    let matches = !!saved && keys.every((key) => saved[key] === values[key]);
    if (
      matches &&
      changePdf &&
      saved?.invoice_path !== (uploadedPath ?? null)
    ) {
      matches = false;
      if (pdfBytes && saved?.invoice_path) {
        const existing = await invoices.download(saved.invoice_path);
        matches =
          !!existing.data &&
          pdfBytes.equals(Buffer.from(await existing.data.arrayBuffer()));
      }
    }
    if (matches && changeCover && saved?.cover_path !== (coverPath ?? null)) {
      matches = false;
      if (coverBytes && saved?.cover_path && covers) {
        const existing = await covers.download(saved.cover_path);
        matches =
          !!existing.data &&
          coverBytes.equals(Buffer.from(await existing.data.arrayBuffer()));
      }
    }
    // Only discard our unique staged object after a definite rejection. A timeout
    // could still commit on the server after a follow-up read.
    const rejected =
      !result.error || /^(23\w{3}|42501)$/.test(result.error.code);
    if (coverPath && covers && rejected && saved?.cover_path !== coverPath)
      await covers.remove([coverPath]);
    if (uploadedPath && rejected && saved?.invoice_path !== uploadedPath)
      await invoices.remove([uploadedPath]);
    if (!matches)
      return {
        error: rejected
          ? "Your changes couldn’t be saved. Reopen the project to see its latest details and try again."
          : "We couldn’t confirm the save. Please try again.",
      };
    if (createNotice) {
      // A concurrent edit can reach the same status. Only the actual transition
      // has an event, while replaying our own committed mutation finds its receipt.
      const receipt = await db
        .from("studio_client_events")
        .select("id")
        .eq("project_id", id)
        .eq("id", noticeId)
        .maybeSingle();
      if (!receipt.error && !receipt.data) createNotice = false;
    }
    committed = !!uploadedPath && saved?.invoice_path === uploadedPath;
  }
  // Storage policies let this cleanup delete only a detached cover, including after a replay.
  if (editing && changeCover && previousCover && covers)
    await covers.remove([previousCover]);
  if (committed && editing && changePdf && previousPath)
    await invoices.remove([previousPath]);
  revalidatePath("/admin");
  if (createNotice) await deliverClientEvent(db, noticeId).catch(() => {});
  revalidatePath("/portal");
  return createNotice ? { ok: true, followupId: noticeId } : { ok: true };
}

export async function markProjectPaid(
  projectId: string,
  clientId: string,
  expectedDue: number | null,
): Promise<Result> {
  const { db } = await member(true);
  if (
    !uuid.test(projectId) ||
    !uuid.test(clientId) ||
    (expectedDue !== null &&
      (!Number.isSafeInteger(expectedDue) ||
        expectedDue < 0 ||
        expectedDue > 99_999_999_999))
  )
    return { error: "Reopen the project and try again." };

  const projects = db.from("projects");
  const update = projects
    .update({ invoice_paid: true, amount_due_cents: 0 })
    .eq("id", projectId)
    .eq("client_id", clientId)
    .eq("invoice_paid", false);
  const matched =
    expectedDue === null
      ? update.is("amount_due_cents", null)
      : update.eq("amount_due_cents", expectedDue);
  const result = await matched.select("id").maybeSingle();
  if (!result.data) {
    // Handle a retry after a successful write without clearing a newly issued balance.
    const current = await projects
      .select("invoice_paid,amount_due_cents")
      .eq("id", projectId)
      .eq("client_id", clientId)
      .maybeSingle();
    if (current.error || (result.error && !current.data?.invoice_paid))
      return { error: "Couldn’t confirm payment. Please try again." };
    if (!current.data?.invoice_paid || current.data.amount_due_cents !== 0) {
      revalidatePath("/admin");
      return {
        error:
          "The billing details changed. Review the current balance before marking it paid.",
      };
    }
  }
  revalidatePath("/admin");
  revalidatePath("/portal");
  return { ok: true };
}
