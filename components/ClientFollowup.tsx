"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  clientFollowup,
  requestProjectFiles,
  saveContactPhone,
} from "@/app/admin/communications";
import type { Followup } from "@/lib/client-event";
import type { Project } from "@/lib/studio";

export function PhoneField({
  id,
  kind,
  phone,
}: {
  id: string;
  kind: "client" | "inquiry";
  phone?: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  if (!editing)
    return (
      <div className="desk-contact-line">
        {phone && (
          <a
            className="desk-contact"
            href={"tel:" + phone.replace(/[^+\d]/g, "")}
          >
            {phone}
          </a>
        )}
        <button
          type="button"
          className="quiet-button"
          onClick={() => setEditing(true)}
        >
          {phone ? "Edit phone" : "Add phone number"}
        </button>
      </div>
    );
  return (
    <form
      className="form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const value = String(new FormData(e.currentTarget).get("phone") || "");
        setBusy(true);
        setError("");
        try {
          const result = await saveContactPhone(kind, id, value);
          if (result.error) setError(result.error);
          else {
            setEditing(false);
            router.refresh();
          }
        } catch {
          setError("Couldn’t save the phone number. Try again.");
        }
        setBusy(false);
      }}
    >
      <label className="field">
        Phone number
        <input
          type="tel"
          name="phone"
          defaultValue={phone || ""}
          autoFocus
          maxLength={40}
        />
      </label>
      <div className="button-row">
        <button className="button ink small" disabled={busy}>
          Save phone
        </button>
        <button
          type="button"
          className="quiet-button"
          disabled={busy}
          onClick={() => setEditing(false)}
        >
          Cancel
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export function RequestFilesButton({
  project,
  onEdit,
  onDone,
}: {
  project: Project;
  onEdit: () => void;
  onDone: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const requestId = useRef("");
  return (
    <div className="desk-file-actions">
      <div
        className="desk-file-controls"
        role="group"
        aria-label="File requests"
      >
        <button
          type="button"
          className="quiet-button"
          disabled={busy}
          onClick={async () => {
            if (!project.collection_url) return onEdit();
            if (busy) return;
            setBusy(true);
            setError("");
            requestId.current ||= crypto.randomUUID();
            try {
              const result = await requestProjectFiles(
                project.id,
                project.collection_url,
                requestId.current,
              );
              if (result.error) setError(result.error);
              else {
                onDone(requestId.current);
                requestId.current = "";
              }
            } catch {
              setError("Couldn’t confirm the file request. Try again.");
            }
            setBusy(false);
          }}
        >
          {busy ? "Requesting…" : "Request files"}
        </button>
        {project.collection_url && (
          <button
            type="button"
            className="quiet-button"
            onClick={onEdit}
            disabled={busy}
          >
            Change upload destination
          </button>
        )}
      </div>
      {error && (
        <span role="alert" className="form-error">
          {error}
        </span>
      )}
    </div>
  );
}

export function FileRequest({
  studioCollection,
  project,
  onDone,
  onClose,
}: {
  project: Project;
  studioCollection: string | null;
  onDone: (id: string) => void;
  onClose: () => void;
}) {
  const [link, setLink] = useState(project.collection_url || "");
  const id = useRef("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="desk-dialog-body form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const url = String(
          new FormData(e.currentTarget).get("collection") || "",
        );
        id.current ||= crypto.randomUUID();
        setBusy(true);
        setError("");
        try {
          const result = await requestProjectFiles(project.id, url, id.current);
          if (result.error) setError(result.error);
          else onDone(id.current);
        } catch {
          setError("Couldn’t confirm this request. Try again.");
        }
        setBusy(false);
      }}
    >
      <h2>Request files</h2>
      <p className="muted">{project.title}</p>
      <label className="field">
        Project upload link
        <input
          name="collection"
          type="url"
          autoFocus
          required
          maxLength={1800}
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://ug.link/…"
        />
        <small>
          Paste the Collect Files invitation for this project’s NAS folder.
        </small>
      </label>
      {studioCollection && link !== studioCollection && (
        <button
          type="button"
          className="quiet-button"
          onClick={() => setLink(studioCollection)}
        >
          Use studio collection
        </button>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="button-row">
        <button className="button ink" disabled={busy}>
          {busy ? "Requesting…" : "Request files"}
        </button>
        <button
          className="quiet-button"
          type="button"
          onClick={onClose}
          disabled={busy}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function ClientFollowup({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<Followup>();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    let active = true;
    clientFollowup(id)
      .then((result) => {
        if (active) {
          setData(result.data);
          setError(result.error || "");
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Couldn’t load the notification. Open it again from the project.",
          );
      });
    return () => {
      active = false;
    };
  }, [id]);
  async function retry() {
    setBusy(true);
    setError("");
    try {
      const result = await clientFollowup(id, true);
      if (result.data) setData(result.data);
      if (result.error) setError(result.error);
    } catch {
      setError("Couldn’t confirm the email. Try again.");
    }
    setBusy(false);
  }
  return (
    <div className="desk-dialog-body form-stack">
      <h2>Client follow-up</h2>
      {data ? (
        <>
          <p role="status" className="muted">
            {data.state === "sent"
              ? "Email sent to " + data.email + "."
              : data.state === "no_email"
                ? "No email address on file. You can share this update by text."
                : data.state === "sending"
                  ? data.retry
                    ? "Email acceptance is unconfirmed. You can safely retry."
                    : "Email acceptance is unconfirmed. Check the Resend log before following up."
                  : data.state === "failed"
                    ? "The email was not sent. You can retry below."
                    : "This email is waiting to send."}
          </p>
          {data.retry && (
            <button
              className="button outline small"
              disabled={busy}
              onClick={retry}
            >
              {busy ? "Sending…" : "Retry email"}
            </button>
          )}
          <div>
            <p className="label">Client phone</p>
            {data.phone ? (
              <a
                className="desk-contact"
                href={"tel:" + data.phone.replace(/[^+\d]/g, "")}
              >
                {data.phone}
              </a>
            ) : (
              <p className="muted">No number on file. Add one under Clients.</p>
            )}
          </div>
          <label className="field">
            Text to send
            <textarea
              readOnly
              rows={4}
              value={data.message}
              ref={text}
              onFocus={(e) => e.target.select()}
            />
          </label>
        </>
      ) : (
        !error && <p role="status">Loading follow-up…</p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="button-row">
        {data && (
          <button
            className="button ink"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(data.message);
                setCopied(true);
              } catch {
                text.current?.focus();
                text.current?.select();
                setError("Select and copy the message above.");
              }
            }}
          >
            {copied ? "Copied" : "Copy message"}
          </button>
        )}
        <button className="quiet-button" type="button" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
