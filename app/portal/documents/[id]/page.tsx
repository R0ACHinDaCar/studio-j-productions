import { notFound } from "next/navigation";
import Link from "next/link";
import { member } from "@/lib/session";
import { studioEmail } from "@/lib/studio";
import {
  documentFields,
  documentHref,
  documentStatus,
  documentTime,
  signingLink,
  validDocumentId,
  type ProjectDocument,
} from "@/lib/documents";
import { SignDocument } from "@/components/SignDocument";
import "@/components/project-documents.css";

export const metadata = {
  title: "Project document",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ReviewDocument({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { db, user } = await member();
  const { id } = await params;
  if (!validDocumentId(id)) notFound();
  const { data, error } = await db
    .from("studio_project_documents")
    .select(documentFields)
    .eq("id", id)
    .maybeSingle();
  if (error) throw Error("Couldn’t open the project document.");
  if (!data) notFound();
  const doc = data as ProjectDocument,
    href = documentHref(id),
    owner = user.email?.toLowerCase() === studioEmail;
  const external = doc.signer_url && signingLink(doc.signer_url);
  return (
    <main id="main" className="doc-review wrap">
      <Link
        className="text-link"
        href={owner ? "/admin?project=" + doc.project_id : "/portal"}
      >
        ← {owner ? "Studio Desk" : "Your studio"}
      </Link>
      <header className="doc-review-head">
        <p className="label">{doc.project_title}</p>
        <h1>{doc.title}</h1>
        <p className="doc-state">{documentStatus(doc)}</p>
      </header>
      {doc.pdf_hash && (
        <>
          <div className="doc-links">
            <a href={href + "/file"} target="_blank" rel="noreferrer">
              Open PDF in a new tab ↗
            </a>
            <a href={href + "/file?download=1"}>Download original PDF</a>
          </div>
          <iframe
            className="doc-preview"
            title={"PDF preview · " + doc.title}
            src={href + "/file"}
          />
          {doc.signed_at ? (
            <section className="doc-confirm">
              <h2>Signature receipt</h2>
              <p>
                Signed by <strong>{doc.typed_name}</strong> on{" "}
                <time dateTime={doc.signed_at}>
                  {documentTime(doc.signed_at)}
                </time>
                .
              </p>
              <p>{doc.recorded_email}</p>
              <a className="button outline small" href={href + "/receipt"}>
                Download signing receipt
              </a>
            </section>
          ) : !owner && !doc.withdrawn_at && doc.consent_text ? (
            <section className="doc-confirm">
              <h2>Sign this document</h2>
              <p>
                Review the PDF before signing. If you need a change or a paper
                copy, message Jake in your studio.
              </p>
              <SignDocument
                id={doc.id}
                hash={doc.pdf_hash}
                consent={doc.consent_text}
              />
            </section>
          ) : null}
        </>
      )}
      {external && (
        <section className="doc-confirm">
          {doc.signed_at && (
            <p>
              Jake recorded completion on{" "}
              <time dateTime={doc.signed_at}>
                {documentTime(doc.signed_at)}
              </time>
              .
            </p>
          )}
          <p>This document is hosted at {new URL(external).hostname}.</p>
          <a
            className="button ink small"
            href={external}
            target="_blank"
            rel="noreferrer"
          >
            {doc.signed_at ? "Open provider document" : "Open signing provider"}{" "}
            ↗
          </a>
        </section>
      )}
    </main>
  );
}
