"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sendNote } from "@/app/portal/actions";
import type { Note } from "@/lib/studio";
export function Thread({
  projectId,
  notes,
  studio = false,
}: {
  projectId: string;
  notes: Note[];
  studio?: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [all, setAll] = useState(false);
  const key = useRef("");
  async function post(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !draft.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      key.current ||= crypto.randomUUID();
      const result = await sendNote(projectId, draft, key.current);
      if (result.error) setError(result.error);
      else {
        setDraft("");
        key.current = "";
        setNotice("Message sent.");
        router.refresh();
      }
    } catch {
      setError("Check your connection and try sending again.");
    }
    setBusy(false);
  }
  return (
    <section className="workspace-card thread">
      <h3>Project messages</h3>
      {notes.length > 5 && (
        <button
          type="button"
          className="quiet-button"
          onClick={() => setAll(!all)}
        >
          {all ? "Show recent messages" : "Show earlier messages"}
        </button>
      )}
      {notes.length ? (
        <ol>
          {(all ? notes : notes.slice(-5)).map((n) => (
            <li key={n.id}>
              <div>
                <strong>
                  {n.sender === "studio"
                    ? studio
                      ? "You"
                      : "Jake · Studio J"
                    : studio
                      ? "Client"
                      : "You"}
                </strong>
                <time dateTime={n.created_at}>
                  {new Intl.DateTimeFormat("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "America/New_York",
                  }).format(new Date(n.created_at))}
                </time>
              </div>
              <p>{n.content}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">
          No messages yet.{" "}
          {studio
            ? "Send the first update to your client."
            : "Send Jake a question or leave feedback on your edit."}
        </p>
      )}
      <form onSubmit={post}>
        <label className="field">
          Your message
          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              key.current = "";
              setNotice("");
            }}
            required
            maxLength={4000}
            rows={3}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="compose-actions">
          <span role="status" className="fine">
            {notice}
          </span>
          <button className="button ink small" disabled={busy || !draft.trim()}>
            {busy ? "Sending…" : "Send message"}
          </button>
        </div>
      </form>
    </section>
  );
}
