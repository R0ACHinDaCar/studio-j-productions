import { member } from "@/lib/session";
import {
  documentFields,
  signingReceipt,
  validDocumentId,
} from "@/lib/documents";
import { privateInvoiceHeaders } from "@/lib/invoice-response";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { db } = await member();
  const { id } = await params;
  const missing = () =>
    new Response("Receipt unavailable.", {
      status: 404,
      headers: privateInvoiceHeaders,
    });
  if (!validDocumentId(id)) return missing();
  const { data, error } = await db
    .from("studio_project_documents")
    .select(documentFields)
    .eq("id", id)
    .maybeSingle();
  if (error)
    return new Response(null, { status: 503, headers: privateInvoiceHeaders });
  const receipt = data && signingReceipt(data);
  if (!receipt) return missing();
  return new Response(receipt, {
    headers: {
      ...privateInvoiceHeaders,
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="studio-j-signature-' + id.slice(0, 8) + '.txt"',
    },
  });
}
