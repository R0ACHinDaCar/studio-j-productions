import { cookies } from "next/headers";
import { guestCookie, guestRequest, validShare } from "@/lib/guest";
import {
  inlineInvoice,
  invoiceBucket,
  invoiceError,
  isInvoicePath,
  privateInvoiceHeaders,
} from "@/lib/invoice-response";

function signedInvoiceUrl(value: unknown) {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const url = new URL(value);
  const origin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
  const prefix = "/storage/v1/object/sign/" + invoiceBucket + "/";
  return url.origin === origin &&
    !url.username &&
    !url.password &&
    url.pathname.startsWith(prefix) &&
    isInvoicePath(url.pathname.slice(prefix.length)) &&
    url.searchParams.has("token")
    ? url
    : null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!validShare(token)) return invoiceError(404);
  const session = (await cookies()).get(guestCookie(token))?.value;
  if (!session)
    return new Response(null, {
      status: 303,
      headers: { ...privateInvoiceHeaders, Location: "/p/" + token },
    });
  try {
    const { status, data } = await guestRequest({
      action: "invoice",
      token,
      session,
    });
    if (status === 403) return invoiceError(404);
    if (status !== 200) return invoiceError(503);
    const url = signedInvoiceUrl(data.url);
    if (!url) return invoiceError(503);
    const file = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    if (!file.ok) return invoiceError(503);
    return inlineInvoice(await file.blob(), request);
  } catch {
    return invoiceError(503);
  }
}
