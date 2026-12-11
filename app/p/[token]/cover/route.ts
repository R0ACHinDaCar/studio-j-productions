import { cookies } from "next/headers";
import { guestCookie, guestRequest, validShare } from "@/lib/guest";
import { coverBucket, coverPathPattern } from "@/lib/cover";
import { coverError, privateCover } from "@/lib/cover-response";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!validShare(token)) return coverError(404);
  const session = (await cookies()).get(guestCookie(token))?.value;
  if (!session) return coverError(404);
  try {
    const result = await guestRequest({ action: "cover", token, session });
    if (result.status === 403) return coverError(404);
    if (result.status !== 200) return coverError(503);
    const url = new URL(result.data.url);
    const prefix = "/storage/v1/object/sign/" + coverBucket + "/";
    if (
      url.origin !== new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin ||
      url.username ||
      url.password ||
      !url.pathname.startsWith(prefix) ||
      !coverPathPattern.test(url.pathname.slice(prefix.length)) ||
      !url.searchParams.has("token")
    )
      return coverError(503);
    const file = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    return file.ok ? privateCover(await file.blob()) : coverError(503);
  } catch {
    return coverError(503);
  }
}
