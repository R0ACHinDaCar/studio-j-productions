"use server";
import { redirect } from "next/navigation";
import { database } from "@/lib/session";
import {
  deskProjectId,
  studioArrivalUrl,
  studioEmail,
  type Result,
} from "@/lib/studio";

export async function signIn(
  admin: boolean,
  _previous: Result,
  form: FormData,
): Promise<Result> {
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password || (admin && email !== studioEmail))
    return { error: "Check your email and password and try again." };
  const db = await database();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error)
    return {
      error:
        error.status === 429
          ? "Too many attempts. Please try again in a few minutes."
          : "We couldn’t sign you in. Check your email and password and try again.",
    };
  if (admin) {
    const id = deskProjectId(form.get("project"));
    redirect(id ? "/admin?project=" + id : "/admin");
  }
  redirect(studioArrivalUrl());
}

export async function signOut() {
  const db = await database();
  await db.auth.signOut({ scope: "local" });
  redirect("/portal/login");
}

type Setup =
  { kind: "invite" | "recovery"; hash: string } | { kind: "session" };
export async function finishSetup(
  token: Setup,
  password: string,
): Promise<{ error?: string; verified?: boolean; ok?: boolean }> {
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  )
    return { error: "Choose a password between 8 and 128 characters." };
  const db = await database();
  if (token.kind === "invite" || token.kind === "recovery") {
    if (
      typeof token.hash !== "string" ||
      !/^[a-f0-9]{32,160}$/i.test(token.hash)
    )
      return { error: "This link is incomplete. Ask Jake for a fresh one." };
    const { error } = await db.auth.verifyOtp({
      token_hash: token.hash,
      type: token.kind,
    });
    if (error)
      return {
        error:
          "This link has expired or has already been used. Ask Jake for a fresh link, or sign in if you already set a password.",
      };
  } else if (token.kind !== "session" || !(await db.auth.getUser()).data.user) {
    return {
      error: "Your setup session has expired. Ask Jake for a fresh link.",
    };
  }
  const { error } = await db.auth.updateUser({ password });
  if (error)
    return {
      error: "Please choose a different password and try again.",
      verified: true,
    };
  return { ok: true };
}

export async function legacySession(input: {
  code?: string;
  access?: string;
  refresh?: string;
}) {
  const db = await database();
  if (input.code)
    return !(await db.auth.exchangeCodeForSession(input.code)).error;
  if (input.access && input.refresh)
    return !(
      await db.auth.setSession({
        access_token: input.access,
        refresh_token: input.refresh,
      })
    ).error;
  return Boolean((await db.auth.getUser()).data.user);
}
