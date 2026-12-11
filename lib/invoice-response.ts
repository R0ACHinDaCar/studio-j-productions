import "server-only";

export const invoiceBucket = "project-invoices";
export const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isInvoicePath(path: string) {
  const parts = path.split("/");
  return (
    parts.length === 2 &&
    projectIdPattern.test(parts[0]) &&
    parts[1].endsWith(".pdf") &&
    projectIdPattern.test(parts[1].slice(0, -4))
  );
}

export const privateInvoiceHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export function inlineInvoice(file: Blob, request?: Request) {
  const disposition =
    request && new URL(request.url).searchParams.get("download") === "1"
      ? "attachment"
      : "inline";
  return new Response(file, {
    headers: {
      ...privateInvoiceHeaders,
      "Content-Type": "application/pdf",
      "Content-Disposition": disposition + '; filename="project-invoice.pdf"',
      "Content-Length": String(file.size),
    },
  });
}

export function invoiceError(status: 404 | 503) {
  return new Response(
    status === 404
      ? "This invoice is unavailable."
      : "The invoice couldn’t be opened. Please try again.",
    { status, headers: privateInvoiceHeaders },
  );
}
