import { member } from "@/lib/session";
import { documentBucket, documentPath, validDocumentId } from "@/lib/documents";
import { privateInvoiceHeaders } from "@/lib/invoice-response";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { db } = await member();
  const { id } = await params;
  const missing = () =>
    new Response("Document unavailable.", {
      status: 404,
      headers: privateInvoiceHeaders,
    });
  if (!validDocumentId(id)) return missing();
  const { data: doc, error } = await db
    .from("studio_project_documents")
    .select("project_id,pdf_hash")
    .eq("id", id)
    .maybeSingle();
  if (error)
    return new Response(null, { status: 503, headers: privateInvoiceHeaders });
  if (!doc?.pdf_hash) return missing();
  const download = new URL(request.url).searchParams.get("download") === "1";
  const link = await db.storage
    .from(documentBucket)
    .createSignedUrl(
      documentPath(doc.project_id, id),
      90,
      download
        ? { download: "studio-j-document-" + id.slice(0, 8) + ".pdf" }
        : {},
    );
  if (link.error || !link.data)
    return new Response(null, { status: 503, headers: privateInvoiceHeaders });
  return new Response(null, {
    status: 307,
    headers: { ...privateInvoiceHeaders, Location: link.data.signedUrl },
  });
}
