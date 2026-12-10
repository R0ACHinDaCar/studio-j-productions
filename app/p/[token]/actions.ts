"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { guestCookie, guestRequest, validShare } from "@/lib/guest";
import type { Result } from "@/lib/studio";
export async function unlock(
  token: string,
  _previous: Result,
  form: FormData,
): Promise<Result> {
  if (!validShare(token))
    return { error: "Check the link and project password with Jake." };
  try {
    const { status, data } = await guestRequest({
      action: "unlock",
      token,
      password: String(form.get("password") ?? ""),
    });
    if (status === 429)
      return { error: "Too many attempts. Please try again in ten minutes." };
    if (status === 403)
      return { error: "Check the link and project password with Jake." };
    if (status !== 200 || !data.session)
      return {
        error: "The project is temporarily unavailable. Try again shortly.",
      };
    (await cookies()).set(guestCookie(token), data.session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/p/" + token,
      maxAge: 8 * 60 * 60,
    });
  } catch {
    return {
      error: "The project is temporarily unavailable. Try again shortly.",
    };
  }
  redirect("/p/" + token);
}
export async function lock(token: string) {
  if (!validShare(token)) redirect("/");
  const jar = await cookies(),
    name = guestCookie(token),
    session = jar.get(name)?.value;
  if (session) await guestRequest({ action: "lock", token, session });
  jar.set(name, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/p/" + token,
    maxAge: 0,
  });
  redirect("/p/" + token);
}
