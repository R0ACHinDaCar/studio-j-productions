"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { issueLink } from "@/app/admin/actions";
import { origin } from "@/lib/studio";
import { Icon } from "./Icon";
export type Recipient = {
  name: string;
  email: string;
  phone?: string | null;
  recovery?: boolean;
  id?: string;
};

export function InviteForm({
  initial,
  onPrepared,
  onClose,
}: {
  initial: Recipient;
  onPrepared: (id: string) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [url, setUrl] = useState(""),
    [name, setName] = useState(initial.name),
    [email, setEmail] = useState(initial.email),
    [phone, setPhone] = useState(initial.phone ?? "");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [prepared, setPrepared] = useState(false);
  async function prepare(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await issueLink(
        name.trim(),
        email.trim(),
        Boolean(initial.recovery),
        initial.id,
        phone,
      );
      if (result.error) setError(result.error);
      else {
        setPrepared(true);
        if (result.path)
          setUrl(
            new URL(
              result.path,
              /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
                ? location.origin
                : origin,
            ).href,
          );
        if (result.ready)
          setNotice(
            "This client already has an account. They can sign in with their existing password.",
          );
        if (result.contactWarning) setNotice(result.contactWarning);
        if (result.clientId) onPrepared(result.clientId);
        router.refresh();
      }
    } catch {
      setError("We couldn’t reach the studio. Please try again.");
    }
    setBusy(false);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied.");
    } catch {
      setNotice("Select the link above and copy it to your message.");
    }
  }
  const message =
    "Hi " +
    name.split(" ")[0] +
    (initial.recovery
      ? ", here’s your client studio password reset link. Open it to choose a new password. "
      : ", here’s the setup link for your client studio at Studio J. Open it to choose your password. ") +
    url;
  return (
    <section className="workspace-card invite-panel" id="invite-panel">
      <div className="card-title">
        <h2>{initial.recovery ? "Reset client access" : "Invite a client"}</h2>
        <button
          className="icon-button"
          onClick={onClose}
          type="button"
          aria-label="Close invitation"
        >
          <Icon name="close" />
        </button>
      </div>
      {!prepared ? (
        <form className="form-stack" onSubmit={prepare}>
          <p className="muted">
            {initial.recovery
              ? "Create a single-use password reset link for this client."
              : "Create a private setup link, then share it with your client by text."}
          </p>
          <div className="two-fields">
            <label className="field">
              Client name
              <input
                autoFocus
                autoComplete="off"
                required
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="field">
              Client email
              <input
                type="email"
                autoComplete="off"
                required
                value={email}
                maxLength={254}
                readOnly={initial.recovery}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </div>
          {!initial.recovery && !initial.id && (
            <label className="field">Phone (optional)<input type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button ink form-primary" disabled={busy}>
            {busy
              ? "Preparing link…"
              : initial.recovery
                ? "Create reset link"
                : "Create invite link"}
          </button>
        </form>
      ) : (
        <div className="form-stack">
          {url && (
            <>
              <p>
                Share this one-time link directly with <strong>{name}</strong>.
                {initial.recovery
                  ? "They’ll choose a new password for their existing studio."
                  : "They’ll choose a password and open their own client studio."}
              </p>
              <label className="field">
                {initial.recovery
                  ? "Password reset link"
                  : "Personal setup link"}
                <input
                  value={url}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <div className="button-row">
                <button className="button ink" onClick={copy}>
                  <Icon name="copy" size={16} />
                  Copy link
                </button>
                <a
                  className="button outline"
                  href={"sms:?&body=" + encodeURIComponent(message)}
                >
                  Open text message
                </a>
              </div>
              <p className="fine">
                If the link expires, create a fresh one here.
              </p>
            </>
          )}
          <span role="status" className="muted">
            {notice}
          </span>
        </div>
      )}
    </section>
  );
}
