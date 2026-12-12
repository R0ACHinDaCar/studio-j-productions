"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signDocument } from "@/app/document-actions";

export function SignDocument({
  id,
  hash,
  consent,
}: {
  id: string;
  hash: string;
  consent: string;
}) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  const router = useRouter();
  if (saved)
    return <p role="status">Signature recorded. Your receipt is ready.</p>;
  return (
    <form
      className="doc-sign"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        if (busy || form.get("consent") !== "yes") return;
        setBusy(true);
        setMessage("");
        try {
          const result = await signDocument(
            id,
            hash,
            String(form.get("name") || ""),
            consent,
          );
          if (result.ok) {
            setSaved(true);
            router.refresh();
          } else setMessage(result.message);
        } catch {
          setMessage(
            "Your connection was interrupted. Reload the document to check its status.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="doc-input">
        Full name
        <input name="name" autoComplete="name" maxLength={120} required />
      </label>
      <label className="doc-consent">
        <input type="checkbox" name="consent" value="yes" required />
        <span>{consent}</span>
      </label>
      <button className="button ink small" disabled={busy}>
        {busy ? "Recording signature…" : "Sign document"}
      </button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
