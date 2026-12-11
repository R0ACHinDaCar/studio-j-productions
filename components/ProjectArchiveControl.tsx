"use client";

import { useState } from "react";
import { setProjectArchived } from "@/app/admin/project-archive";

export function ProjectArchiveControl({
  projectId,
  archived,
  onMoved,
}: {
  projectId: string;
  archived: boolean;
  onMoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function move() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await setProjectArchived(projectId, !archived);
      if (result.error) setError(result.error);
      else onMoved();
    } catch {
      setError("Couldn’t move this project. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="desk-archive-action">
      <button
        type="button"
        className="quiet-button"
        disabled={busy}
        onClick={move}
      >
        {busy ? "Moving…" : archived ? "Restore project" : "Archive project"}
      </button>
      {error && (
        <span className="form-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
