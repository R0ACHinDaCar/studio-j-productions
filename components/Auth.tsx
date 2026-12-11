"use client";
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import {
  signIn,
  finishSetup,
  legacySession,
  signOut,
} from "@/app/auth/actions";
import { studioEmail } from "@/lib/studio";

export function SignOut() {
  return (
    <form action={signOut}>
      <button className="quiet-button">Sign out</button>
    </form>
  );
}

export function PasswordField({ fresh = false }: { fresh?: boolean }) {
  const [show, setShow] = useState(false);
  const passwordId = useId();
  return (
    <div className="field">
      <label htmlFor={passwordId}>Password</label>
      <span className="password-wrap">
        <input
          id={passwordId}
          name="password"
          required
          type={show ? "text" : "password"}
          minLength={fresh ? 8 : undefined}
          maxLength={fresh ? 128 : undefined}
          autoComplete={fresh ? "new-password" : "current-password"}
          aria-describedby={fresh ? "pw-help" : undefined}
        />
        <button
          type="button"
          aria-controls={passwordId}
          aria-label={show ? "Hide password" : "Show password"}
          onClick={() => setShow(!show)}
        >
          {show ? "Hide" : "Show"}
        </button>
      </span>
      {fresh && <small id="pw-help">Use at least 8 characters.</small>}
    </div>
  );
}
export function Login({ admin = false }: { admin?: boolean }) {
  const [state, action, pending] = useActionState(signIn.bind(null, admin), {});
  return (
    <main id="main" className={admin ? "auth-main" : "client-entry wrap"}>
      <section className={admin ? "auth-box" : "client-signin"}>
        <p className="label">{admin ? "Studio admin" : "Client studio"}</p>
        <h1>
          {admin ? "Studio sign in" : <>Welcome <em>back.</em></>}
        </h1>
        <p>
          {admin
            ? "Manage clients, projects, and inquiries."
            : "Sign in to your personal studio for your latest cuts, files, and messages from Jake."}
        </p>
        <form action={action} className="form-stack">
          <label className="field">
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </label>
          <PasswordField />
          {state.error && (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          )}
          <button className={admin ? "auth-submit" : "button ink"} disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        {!admin && (
          <details className="auth-help">
            <summary>Need help getting in?</summary>
            <p>
              New clients can open the setup link Jake shared by text. For a
              fresh link, reply to Jake directly or{" "}
              <a href={"mailto:" + studioEmail}>contact the studio</a>.
            </p>
          </details>
        )}
      </section>
      {!admin && (
        <div className="client-print" aria-hidden="true">
          <img src="/media/studio-first-light.webp" width="1040" height="960" alt="" />
        </div>
      )}
    </main>
  );
}

type Token =
  { kind: "invite" | "recovery"; hash: string } | { kind: "session" };
export function Join({ legacy = false }: { legacy?: boolean }) {
  const [token, setToken] = useState<Token | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function read() {
      const hash = new URLSearchParams(location.hash.slice(1));
      const query = new URLSearchParams(location.search);
      const kind =
        hash.has("recovery") || query.get("type") === "recovery"
          ? "recovery"
          : "invite";
      const value = hash.get(kind) || query.get("token_hash");
      if (value) {
        sessionStorage.removeItem("sj-finish");
        setToken({ kind, hash: value });
      } else if (hash.has("error") || query.has("error"))
        setError("This link has expired. Ask Jake for a fresh one.");
      else if (
        legacy &&
        (await legacySession({
          code: query.get("code") ?? undefined,
          access: hash.get("access_token") ?? undefined,
          refresh: hash.get("refresh_token") ?? undefined,
        }))
      ) {
        setToken({ kind: "session" });
        history.replaceState(null, "", "/auth/confirm");
      } else if (
        sessionStorage.getItem("sj-finish") === "1" &&
        (await legacySession({}))
      )
        setToken({ kind: "session" });
      else
        setError(
          "Open the personal setup link Jake shared with you. If it has expired, ask Jake for a fresh link.",
        );
      setReady(true);
    }
    read().catch(() => {
      setReady(true);
      setError(
        "We couldn’t open your setup link. Please reopen it and try again.",
      );
    });
  }, [legacy]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token || busy) return;
    const password = String(
      new FormData(e.currentTarget).get("password") ?? "",
    );
    setBusy(true);
    setError("");
    try {
      const result = await finishSetup(token, password);
      if (result.ok) {
        sessionStorage.removeItem("sj-finish");
        location.replace("/portal");
        return;
      }
      if (result.verified) {
        setToken({ kind: "session" });
        sessionStorage.setItem("sj-finish", "1");
        history.replaceState(null, "", "/join");
      }
      setError(result.error ?? "Please try again.");
    } catch {
      setError(
        "We couldn’t finish setup. Check your connection and try again.",
      );
    }
    setBusy(false);
  }
  return (
    <main id="main" className="auth-main">
      <section className="auth-box">
        <p className="label">Client studio</p>
        <h1>
          {token?.kind === "recovery"
            ? "Reset your password"
            : "Welcome to your studio."}
        </h1>
        {ready && token ? (
          <>
            <p>
              Choose a password to open your studio. You can use it to sign
              in next time.
            </p>
            <form className="form-stack" onSubmit={submit}>
              <PasswordField fresh />
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <button className="auth-submit" disabled={busy}>
                {busy ? "Opening your studio…" : "Open my studio"}
              </button>
            </form>
          </>
        ) : (
          <>
            <p role="status">{ready ? error : "Opening your setup link…"}</p>
            {ready && (
              <Link className="text-link" href="/portal/login">
                Go to sign in
              </Link>
            )}
          </>
        )}
      </section>
    </main>
  );
}
