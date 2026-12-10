import { NextRequest, NextResponse } from "next/server";
import { guestCookie, guestRequest, validShare } from "@/lib/guest";

function isSameOriginForm(request: NextRequest) {
  // Browsers compute this before any reverse proxy rewrites the request host.
  // It also survives an already-open form's older no-referrer policy.
  const site = request.headers.get("sec-fetch-site");
  if (site !== null) return site === "same-origin";

  const source =
    request.headers.get("origin") ?? request.headers.get("referer");
  if (!source || !URL.canParse(source)) return false;
  const origin = new URL(source);
  const protocol =
    process.env.VERCEL === "1" ? "https:" : request.nextUrl.protocol;
  return (
    (protocol === "https:" || protocol === "http:") &&
    origin.protocol === protocol &&
    origin.host === request.headers.get("host")
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!validShare(token))
    return new Response("Invalid project link.", { status: 404 });
  const url = request.nextUrl.clone();
  url.pathname = "/p/" + token;
  url.search = "";
  if (!isSameOriginForm(request))
    return new Response("Invalid form origin.", { status: 403 });
  function redirectToGate(notice?: string) {
    if (notice) url.searchParams.set("notice", notice);
    return new NextResponse(null, {
      status: 303,
      headers: {
        Location: url.pathname + url.search,
        "Cache-Control": "private, no-store",
      },
    });
  }
  const name = guestCookie(token);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: url.pathname,
  };
  if (Number(request.headers.get("content-length")) > 4096)
    return redirectToGate("denied");
  try {
    const data = await request.formData();
    if (data.get("operation") === "lock") {
      const session = request.cookies.get(name)?.value;
      if (session) await guestRequest({ action: "lock", token, session });
      const res = redirectToGate();
      res.cookies.set(name, "", { ...cookieOptions, maxAge: 0 });
      return res;
    }
    const password = data.get("password");
    if (
      typeof password !== "string" ||
      !password ||
      new TextEncoder().encode(password).length > 72
    )
      return redirectToGate("denied");
    const { status, data: result } = await guestRequest({
      action: "unlock",
      token,
      password,
    });
    if (status !== 200 || !result.session)
      return redirectToGate(
        status === 429 ? "limited" : status === 403 ? "denied" : "unavailable",
      );
    const res = redirectToGate();
    res.cookies.set(name, result.session, {
      ...cookieOptions,
      maxAge: 8 * 60 * 60,
    });
    return res;
  } catch {
    return redirectToGate("unavailable");
  }
}
