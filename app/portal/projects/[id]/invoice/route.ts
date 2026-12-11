import { member } from "@/lib/session";
import {
  inlineInvoice,
  invoiceBucket,
  invoiceError,
  isInvoicePath,
  projectIdPattern,
} from "@/lib/invoice-response";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { db } = await member();
  const { id } = await params;
  if (!projectIdPattern.test(id)) return invoiceError(404);
  const { data: project, error } = await db
    .from("projects")
    .select("invoice_path")
    .eq("id", id)
    .maybeSingle();
  if (error) return invoiceError(503);
  const path = project?.invoice_path;
  if (!path || !isInvoicePath(path) || !path.startsWith(id.toLowerCase() + "/"))
    return invoiceError(404);

  const file = await db.storage.from(invoiceBucket).download(path);
  return file.data ? inlineInvoice(file.data, request) : invoiceError(503);
}
