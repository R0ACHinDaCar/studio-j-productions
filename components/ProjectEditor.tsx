"use client";
import { useRef, useState } from "react";
import { CoverField } from "./CoverField";
import { DeliveryFields } from "./DeliveryFields";
import { saveProject } from "@/app/admin/actions";
import { statuses, type Project } from "@/lib/studio";
import { todayInStudio } from "@/lib/project-dates";
import { amountForInput, maxInvoiceBytes } from "@/lib/invoice-input";
export function ProjectEditor({
  clientId,
  project,
  onSaved,
  onCancel,
}: {
  clientId: string;
  project?: Project;
  onSaved: (id: string, followupId?: string) => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [invoicePdf, setInvoicePdf] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [preparingCover, setPreparingCover] = useState(false);
  const newId = useRef("");
  const eventId = useRef("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || preparingCover) return;
    const data = new FormData(e.currentTarget);
    newId.current ||= crypto.randomUUID();
    const id = project?.id || newId.current;
    data.set("id", id);
    data.set("clientId", clientId);
    eventId.current ||= crypto.randomUUID();
    data.set("noticeId", eventId.current);
    if (project) data.set("previousStatus", project.status);
    if (invoicePdf) data.set("invoicePdf", invoicePdf);
    else data.delete("invoicePdf");
    if (cover) data.set("coverPhoto", cover);
    if (project && (cover || data.has("removeCover"))) {
      data.set("previousCoverPath", project.cover_path ?? "");
      data.set("previousThumbnail", project.thumbnail_url ?? "");
    }
    if (project) {
      for (const [field, original] of [
        ["photos", project.photo_link],
        ["video", project.video_link],
        ["files", project.nas_link],
        ["completionDate", project.completion_date],
        ["paidOn", project.paid_on],
      ] as const) {
        if (data.get(field) === (original ?? "")) data.delete(field);
        else if (data.has(field)) data.set("previous_" + field, original ?? "");
      }
      data.set("previousInvoicePath", project.invoice_path ?? "");
      data.set("previousAmountDue", amountForInput(project.amount_due_cents));
      data.set("previousInvoicePaid", String(project.invoice_paid === true));
      if (data.get("invoice") === (project.invoice_link ?? ""))
        data.delete("invoice");
    }
    setBusy(true);
    setError("");
    try {
      const r = await saveProject(data, Boolean(project));
      if (r.error) setError(r.error);
      else onSaved(id, r.followupId);
    } catch {
      setError("We couldn’t save this project. Please try again.");
    }
    setBusy(false);
  }
  return (
    <form className="workspace-card form-stack editor" onSubmit={submit}>
      <h3>{project ? "Edit project" : "New project"}</h3>
      <div className="two-fields">
        <label className="field">
          Project title
          <input
            name="title"
            autoFocus
            required
            maxLength={160}
            defaultValue={project?.title}
          />
        </label>
        <label className="field">
          Status
          <select name="status" defaultValue={project?.status || statuses[0]}>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="field">
        <label htmlFor="project-completion">Projected completion</label>
        <input
          id="project-completion"
          type="date"
          name="completionDate"
          aria-describedby="completion-reminder"
          defaultValue={project?.completion_date ?? ""}
        />
        <small id="completion-reminder">
          You’ll get an email three days before this date.
        </small>
      </div>
      <label className="field">
        Description
        <textarea
          name="description"
          rows={2}
          maxLength={4000}
          defaultValue={project?.description ?? ""}
        />
      </label>
      <DeliveryFields project={project} />
      <CoverField
        project={project}
        onChange={(file, preparing) => {
          setCover(file);
          setPreparingCover(preparing);
        }}
      />
      <div className="form-stack" role="group" aria-label="Billing">
        <h4>Billing</h4>
        {project?.invoice_paid && (
          <label className="field">
            Paid on
            <input
              type="date"
              name="paidOn"
              max={todayInStudio()}
              defaultValue={project.paid_on ?? ""}
            />
          </label>
        )}
        <label className="field">
          Amount due (USD)
          <input
            name="amountDue"
            type="number"
            inputMode="decimal"
            min="0"
            max="999999999.99"
            step="0.01"
            placeholder="0.00"
            defaultValue={amountForInput(project?.amount_due_cents)}
          />
        </label>
        <label className="field">
          {project?.invoice_path ? "Replace invoice PDF" : "Upload invoice PDF"}
          <input
            name="invoicePdf"
            type="file"
            accept=".pdf,application/pdf"
            onChange={(event) => {
              const input = event.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              const message =
                file.size > maxInvoiceBytes
                  ? "Choose a PDF that is 3 MB or smaller."
                  : "";
              input.setCustomValidity(message);
              setInvoicePdf(file);
              setError(message);
            }}
          />
          <small>PDF up to 3 MB.</small>
        </label>
        {project?.invoice_path && !invoicePdf && (
          <label className="share-option">
            <input type="checkbox" name="removeInvoicePdf" />
            Remove the current PDF
          </label>
        )}
        <details open={project?.invoice_link ? true : undefined}>
          <summary>Use an invoice link</summary>
          <label className="field">
            Invoice link
            <input
              name="invoice"
              type="url"
              maxLength={2000}
              defaultValue={project?.invoice_link ?? ""}
            />
            <small>Clients see this link when there’s no uploaded PDF.</small>
          </label>
        </details>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="button-row">
        <button className="button ink" disabled={busy || preparingCover}>
          {busy ? "Saving…" : "Save project"}
        </button>
        <button
          className="quiet-button"
          onClick={onCancel}
          type="button"
          disabled={busy}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
