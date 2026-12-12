"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  beginDocumentUpload,
  listDocuments,
  manageDocument,
  publishDocument,
} from "@/app/document-actions";
import {
  documentByteLimit,
  documentHref,
  documentStatus,
  documentTime,
  signingLink,
  type ProjectDocument,
} from "@/lib/documents";
import "./project-documents.css";

export function ProjectDocuments({
  projectId,
  clientId,
}: {
  projectId: string;
  clientId?: string;
}) {
  const [docs, setDocs] = useState<ProjectDocument[]>([]),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [version, refresh] = useState(0),
    [busy, setBusy] = useState(false),
    [mode, setMode] = useState<"pdf" | "link">("pdf");
  const draft = useRef<string | null>(null),
    composer = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const result = await listDocuments(projectId);
        if (!alive) return;
        if (result.ok) {
          setDocs(result.value);
          setError("");
        } else setError(result.message);
      } catch {
        if (alive) setError("Couldn’t load this project’s documents.");
      }
    };
    void load();
    window.addEventListener("pageshow", load);
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      window.removeEventListener("pageshow", load);
      window.removeEventListener("focus", load);
    };
  }, [projectId, version]);
  const complete = (message: string) => {
    setNotice(message);
    refresh((v) => v + 1);
  };
  async function add(form: HTMLFormElement) {
    if (!clientId || busy) return;
    setBusy(true);
    setNotice("");
    const data = new FormData(form),
      id = (draft.current ??= crypto.randomUUID());
    try {
      const title = String(data.get("title") || "").trim();
      if (!title) throw Error("Enter a document title.");
      const input = { id, project: projectId, client: clientId, title };
      if (mode === "pdf") {
        const file = data.get("pdf");
        if (
          !(file instanceof File) ||
          !file.name.toLowerCase().endsWith(".pdf") ||
          !file.size ||
          file.size > documentByteLimit
        )
          throw Error("Choose a PDF up to 10 MB.");
        const upload = await beginDocumentUpload(projectId, clientId, id);
        if (!upload.ok) throw Error(upload.message);
        const payload = new FormData();
        payload.append("cacheControl", "0");
        payload.append(
          "",
          new File([file], file.name, { type: "application/pdf" }),
        );
        const sent = await fetch(upload.value, {
          method: "PUT",
          headers: {
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            "x-upsert": "false",
          },
          body: payload,
        });
        // A duplicate may be the same upload after an interrupted publish response.
        if (!sent.ok && sent.status !== 409) {
          const detail = await sent.json().catch(() => null);
          if (detail?.error !== "Duplicate" && detail?.statusCode !== "409")
            throw Error("Couldn’t upload the PDF. Try again.");
        }
      }
      const link =
        mode === "link"
          ? signingLink(String(data.get("url") || "").trim())
          : undefined;
      if (mode === "link" && !link)
        throw Error("Enter a complete HTTPS signing link.");
      const result = await publishDocument({
        ...input,
        ...(link ? { url: link } : {}),
      });
      if (!result.ok) throw Error(result.message);
      form.reset();
      draft.current = null;
      setMode("pdf");
      if (composer.current) composer.current.open = false;
      complete("Document added to the client’s studio.");
    } catch (e) {
      setNotice(
        e instanceof Error
          ? e.message
          : "The document couldn’t be added. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function manage(id: string, action: "withdraw" | "external-complete") {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      const result = await manageDocument(id, action);
      if (result.ok)
        complete(
          action === "withdraw"
            ? "Document withdrawn."
            : "External completion recorded.",
        );
      else setNotice(result.message);
    } catch {
      setNotice(
        "Couldn’t update the document. Refresh its status and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!clientId && !docs.length && !error) return null;
  return (
    <section className="project-documents">
      <h3>Documents</h3>
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="quiet-button"
            onClick={() => refresh((v) => v + 1)}
          >
            Try again
          </button>
        </p>
      )}
      {docs.length > 0 && (
        <ul className="doc-list">
          {docs.map((doc) => (
            <li key={doc.id}>
              <div className="doc-row">
                <div>
                  <strong>{doc.title}</strong>
                  <small>
                    {documentStatus(doc)}
                    {doc.signed_at ? " · " + documentTime(doc.signed_at) : ""}
                  </small>
                </div>
                <Link
                  className="doc-review-link"
                  prefetch={false}
                  href={documentHref(doc.id)}
                >
                  {clientId || doc.signed_at || doc.withdrawn_at
                    ? "View document"
                    : "Review and sign"}{" "}
                  <span aria-hidden="true">↗</span>
                </Link>
              </div>
              {clientId && !doc.signed_at && !doc.withdrawn_at && (
                <details className="doc-manage">
                  <summary>Manage document</summary>
                  <p>
                    {doc.signer_url
                      ? "Check the signature in the provider’s account before recording completion."
                      : "Withdrawing removes the pending document from the client’s studio."}
                  </p>
                  {doc.signer_url && (
                    <button
                      disabled={busy}
                      onClick={() => manage(doc.id, "external-complete")}
                    >
                      Record external completion
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => manage(doc.id, "withdraw")}
                  >
                    Withdraw document
                  </button>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      {clientId && (
        <details className="doc-compose" ref={composer}>
          <summary>Add document</summary>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void add(event.currentTarget);
            }}
          >
            <p>Documents appear in the client’s signed-in studio.</p>
            <div className="doc-template">
              <a
                href="/forms/portfolio-release.pdf"
                download="Studio J portfolio release.pdf"
              >
                Download blank portfolio release (PDF)
              </a>
              <small>
                Complete all fields and permission choices, then save the final
                PDF before uploading it for signature.
              </small>
            </div>
            <fieldset disabled={busy}>
              <label className="doc-input">
                Document title
                <input
                  name="title"
                  required
                  maxLength={150}
                  placeholder="e.g. Wedding film agreement"
                  onChange={() => {
                    draft.current = null;
                  }}
                />
              </label>
              <label className="doc-input">
                Signing method
                <select
                  value={mode}
                  onChange={(event) => {
                    draft.current = null;
                    setMode(event.target.value === "link" ? "link" : "pdf");
                  }}
                >
                  <option value="pdf">Sign a PDF in the studio</option>
                  <option value="link">Use a signing provider link</option>
                </select>
              </label>
              {mode === "pdf" ? (
                <label className="doc-input">
                  Final PDF · up to 10 MB
                  <input
                    type="file"
                    name="pdf"
                    accept="application/pdf,.pdf"
                    required
                    onChange={() => {
                      draft.current = null;
                    }}
                  />
                  <small>
                    Fill in any terms and selections before uploading. The
                    client signs this exact file.
                  </small>
                </label>
              ) : (
                <label className="doc-input">
                  Provider signing link
                  <input
                    type="url"
                    name="url"
                    required
                    placeholder="https://"
                    onChange={() => {
                      draft.current = null;
                    }}
                  />
                </label>
              )}
              <button className="button ink small" disabled={busy}>
                {busy ? "Adding…" : "Add to client studio"}
              </button>
            </fieldset>
          </form>
        </details>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
