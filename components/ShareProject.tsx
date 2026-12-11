"use client";
import { useEffect, useRef, useState } from "react";
import { shareSettings } from "@/app/admin/sharing";
import { origin, type Project } from "@/lib/studio";
import { Icon } from "./Icon";

export function ShareProject({
  project,
  initialContact,
  onCreated,
  onClose,
}: {
  project?: Project;
  initialContact?: string;
  onCreated: (clientId: string, projectId: string) => void;
  onClose: () => void;
}) {
  const id = useRef(project?.id || "");
  const [token, setToken] = useState(""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false);
  const [includeInvoice, setIncludeInvoice] = useState(false),
    [editing, setEditing] = useState(false),
    [created, setCreated] = useState(false);
  const [loading, setLoading] = useState(Boolean(project)),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0),
    [inspectionFailed, setInspectionFailed] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  useEffect(() => {
    if (!project) return;
    let active = true;
    setLoading(true);
    setInspectionFailed(false);
    setError("");
    shareSettings({ action: "inspect", projectId: project.id })
      .then((r) => {
        if (!active) return;
        if (r.error) {
          setError(r.error);
          setInspectionFailed(true);
        } else {
          setToken(r.token ?? "");
          setIncludeInvoice(!!r.invoice);
        }
      })
      .catch(() => {
        if (active) {
          setError("Couldn’t load sharing settings.");
          setInspectionFailed(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [project?.id, reload]); // The selected project's identity controls this read.
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    id.current ||= crypto.randomUUID();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const fresh = !project && !created;
      const result = await shareSettings({
        action: "set",
        projectId: id.current,
        password,
        invoice: includeInvoice,
        ...(fresh
          ? {
              contact: String(form.get("contact") ?? ""),
              title: String(form.get("title") ?? ""),
              files: String(form.get("files") ?? ""),
            }
          : {}),
      });
      if (result.error || !result.token)
        setError(result.error || "Couldn’t create the link.");
      else {
        setToken(result.token);
        setEditing(false);
        setCreated(true);
        setShow(false);
        setNotice("Project link ready.");
        if (result.clientId) onCreated(result.clientId, id.current);
      }
    } catch {
      setError("Check your connection and try again.");
    }
    setBusy(false);
  }
  async function turnOff() {
    setBusy(true);
    setError("");
    try {
      const result = await shareSettings({
        action: "disable",
        projectId: id.current,
      });
      if (result.error) setError(result.error);
      else {
        setToken("");
        setPassword("");
        setEditing(false);
        setConfirmOff(false);
        setNotice("The link is off. Previously opened sessions are locked.");
      }
    } catch {
      setError("Couldn’t turn off the link. Please try again.");
    }
    setBusy(false);
  }
  function generate() {
    const bytes = crypto.getRandomValues(new Uint8Array(16)),
      alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    setPassword(
      Array.from(bytes, (b) => alphabet[b % 32])
        .join("")
        .match(/.{4}/g)!
        .join("-"),
    );
    setShow(true);
  }
  async function copy(value: string, what: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(what + " copied.");
    } catch {
      setNotice("Select the " + what.toLowerCase() + " and copy it manually.");
    }
  }
  const base =
    typeof window !== "undefined" &&
    /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
      ? location.origin
      : origin;
  const url = base + "/p/" + token;
  return (
    <section className="workspace-card invite-panel share-panel">
      <div className="card-title">
        <div>
          <p className="label">Password-protected access</p>
          <h2>{project ? "Share project" : "One-off project"}</h2>
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={onClose}
          aria-label="Close project sharing"
        >
          <Icon name="close" />
        </button>
      </div>
      {loading ? (
        <p role="status">Loading sharing settings…</p>
      ) : inspectionFailed ? (
        <button
          className="button outline"
          onClick={() => setReload((v) => v + 1)}
        >
          Retry
        </button>
      ) : token && !editing ? (
        <div className="form-stack">
          <p>
            Anyone with this link and its password can open this project’s
            details and files
            {includeInvoice
              ? ", including the invoice and amount due when available"
              : ""}
            .
          </p>
          <label className="field">
            Project link
            <input value={url} readOnly onFocus={(e) => e.target.select()} />
          </label>
          <div className="button-row">
            <button className="button ink" onClick={() => copy(url, "Link")}>
              <Icon name="copy" size={16} />
              Copy link
            </button>
            <a
              className="button outline"
              href={
                "sms:?&body=" +
                encodeURIComponent("Here’s your Studio J project: " + url)
              }
            >
              Open text message
            </a>
          </div>
          {password && (
            <>
              <label className="field">
                Project password
                <span className="password-wrap">
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    readOnly
                    onFocus={(e) => e.target.select()}
                  />
                  <button type="button" onClick={() => setShow(!show)}>
                    {show ? "Hide" : "Show"}
                  </button>
                </span>
              </label>
              <div className="button-row">
                <button
                  className="quiet-button"
                  onClick={() => copy(password, "Password")}
                >
                  Copy password
                </button>
                <span className="fine">Share the password separately.</span>
              </div>
            </>
          )}
          {confirmOff ? (
            <div className="button-row">
              <p>Lock this link for everyone?</p>
              <button
                className="button outline small"
                onClick={turnOff}
                disabled={busy}
              >
                Yes, turn off
              </button>
              <button
                className="quiet-button"
                onClick={() => setConfirmOff(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="button-row">
              <button
                className="quiet-button"
                onClick={() => {
                  setEditing(true);
                  setPassword("");
                  setNotice("");
                }}
              >
                Replace link and password
              </button>
              <button
                className="quiet-button"
                onClick={() => setConfirmOff(true)}
              >
                Turn off link
              </button>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="form-stack">
          <p className="muted">
            {editing
              ? "A replacement locks the previous link and its open sessions."
              : "Share a private project without asking the client to create an account."}
          </p>
          {!project && !created && (
            <>
              <div className="two-fields">
                <label className="field">
                  Client name
                  <input
                    name="contact"
                    defaultValue={initialContact}
                    required
                    maxLength={120}
                  />
                </label>
                <label className="field">
                  Project title
                  <input name="title" required maxLength={160} />
                </label>
              </div>
              <label className="field">
                Project files link <span className="optional">Optional</span>
                <input name="files" type="url" maxLength={2000} />
              </label>
            </>
          )}
          {project && (
            <p>
              <strong>{project.title}</strong>
            </p>
          )}
          <label className="field">
            Project password
            <span className="password-wrap">
              <input
                type={show ? "text" : "password"}
                required
                minLength={10}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button type="button" onClick={() => setShow(!show)}>
                {show ? "Hide" : "Show"}
              </button>
            </span>
            <small>Use at least 10 characters.</small>
          </label>
          <div className="button-row">
            <button type="button" className="quiet-button" onClick={generate}>
              Generate a password
            </button>
          </div>
          <label className="share-option">
            <input
              type="checkbox"
              checked={includeInvoice}
              onChange={(e) => setIncludeInvoice(e.target.checked)}
            />
            Share invoice and amount due
          </label>
          <div className="button-row">
            <button className="button ink" disabled={busy}>
              {busy
                ? "Saving…"
                : editing
                  ? "Replace link"
                  : "Create project link"}
            </button>
            {editing && (
              <button
                type="button"
                className="quiet-button"
                onClick={() => {
                  setEditing(false);
                  setPassword("");
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <p role="status" className="fine">
        {notice}
      </p>
    </section>
  );
}
