"use client";
import { useRef, useState } from "react";
import { saveProject } from "@/app/admin/actions";
import { statuses, type Project } from "@/lib/studio";
export function ProjectEditor({
  clientId,
  project,
  onSaved,
  onCancel,
}: {
  clientId: string;
  project?: Project;
  onSaved: (id: string) => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const newId = useRef("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    newId.current ||= crypto.randomUUID();
    const id = project?.id || newId.current;
    data.set("id", id);
    data.set("clientId", clientId);
    setBusy(true);
    setError("");
    try {
      const r = await saveProject(data, Boolean(project));
      if (r.error) setError(r.error);
      else onSaved(id);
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
      <label className="field">
        Description
        <textarea
          name="description"
          rows={2}
          maxLength={4000}
          defaultValue={project?.description ?? ""}
        />
      </label>
      <label className="field">
        Project files link
        <input
          name="files"
          type="url"
          maxLength={2000}
          defaultValue={project?.nas_link ?? ""}
        />
      </label>
      <div className="two-fields">
        <label className="field">
          Invoice link
          <input
            name="invoice"
            type="url"
            maxLength={2000}
            defaultValue={project?.invoice_link ?? ""}
          />
        </label>
        <label className="field">
          Cover image link
          <input
            name="thumbnail"
            type="url"
            maxLength={2000}
            defaultValue={project?.thumbnail_url ?? ""}
          />
        </label>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="button-row">
        <button className="button ink" disabled={busy}>
          {busy ? "Saving…" : "Save project"}
        </button>
        <button className="quiet-button" onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}
