"use client";
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import {
  signIn,
  finishSetup,
  legacySession,
  signOut,
} from "@/app/auth/actions";
import { studioArrivalUrl, studioEmail } from "@/lib/studio";

export function SignOut() {
  return (
    <form action={signOut}>
      <button className="quiet-button">Sign out</button>
    </form>
  );
}

export function PasswordField({
  fresh = false,
  label = "Password",
}: {
  fresh?: boolean;
  label?: string;
}) {
  const [show, setShow] = useState(false);
  const passwordId = useId();
  return (
    <div className="field">
      <label htmlFor={passwordId}>{label}</label>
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
          {admin ? (
            "Studio sign in"
          ) : (
            <>
              Welcome <em>back.</em>
            </>
          )}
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
          <button
            className={admin ? "auth-submit" : "button ink"}
            disabled={pending}
          >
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
          <img
            src="/media/studio-first-light.webp"
            width="1040"
            height="960"
            alt=""
          />
        </div>
      )}
    </main>
  );
}

type SetupMode = "invite" | "recovery";
type Token = { kind: SetupMode; hash: string } | { kind: "session" };

function readVerifiedMode(): SetupMode | null {
  try {
    const value = sessionStorage.getItem("sj-finish");
    if (value === "recovery") return "recovery";
    return value === "invite" || value === "1" ? "invite" : null;
  } catch {
    return null;
  }
}

function rememberVerifiedMode(mode: SetupMode | null) {
  try {
    if (mode) sessionStorage.setItem("sj-finish", mode);
    else sessionStorage.removeItem("sj-finish");
  } catch {
    // A verified client can still finish in this tab when storage is unavailable.
  }
}

export function Join({ legacy = false }: { legacy?: boolean }) {
  const [token, setToken] = useState<Token | null>(null);
  const [isRecovery, setIsRecovery] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const mounted = useRef(false);
  const linkHash = useRef("");
  function stillOnLink() {
    return (
      mounted.current &&
      (location.hash === linkHash.current || location.hash === "#main")
    );
  }
  useEffect(() => {
    mounted.current = true;
    function changeLink() {
      if (stillOnLink()) return;
      mounted.current = false;
      setToken(null);
      setReady(false);
      location.reload();
    }
    window.addEventListener("hashchange", changeLink);
    return () => {
      mounted.current = false;
      window.removeEventListener("hashchange", changeLink);
    };
  }, []);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    linkHash.current = location.hash;
    async function read() {
      const fragment = new URLSearchParams(location.hash.slice(1));
      const query = new URLSearchParams(location.search);
      const param = (key: string) => fragment.get(key) ?? query.get(key);
      const invite = param("invite");
      const recovery = param("recovery");
      const value = recovery ?? invite ?? param("token_hash");
      const type =
        recovery !== null
          ? "recovery"
          : invite !== null
            ? "invite"
            : param("type");
      const code = query.get("code") || undefined;
      const access = fragment.get("access_token") || undefined;
      const refresh = fragment.get("refresh_token") || undefined;
      const hasSessionInput = Boolean(code || access || refresh);
      const linkError =
        param("error") || param("error_code") || param("error_description");
      const fresh = value !== null || hasSessionInput || Boolean(linkError);
      const savedMode = fresh ? null : readVerifiedMode();
      const mode: SetupMode =
        type === "invite" || type === "recovery"
          ? type
          : (savedMode ?? "invite");
      setIsRecovery(mode === "recovery");
      if (fresh) rememberVerifiedMode(null);

      if (linkError) {
        setError("This link has expired. Ask Jake for a fresh one.");
      } else if (value) {
        setToken({ kind: mode, hash: value });
      } else {
        const canReadSession = hasSessionInput
          ? Boolean(code || (access && refresh))
          : value === null && Boolean(legacy || savedMode);
        const verified =
          canReadSession && (await legacySession({ code, access, refresh }));
        if (!stillOnLink()) return;
        if (verified) {
          setToken({ kind: "session" });
          rememberVerifiedMode(mode);
          history.replaceState(history.state, "", location.pathname);
          linkHash.current = "";
        } else {
          rememberVerifiedMode(null);
          setError(
            "Open the link Jake shared with you. If it has expired, ask Jake for a fresh one.",
          );
        }
      }
      setReady(true);
    }
    read().catch(() => {
      if (!stillOnLink()) return;
      setReady(true);
      setError("We couldn’t open this link. Please reopen it and try again.");
    });
  }, [legacy]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token || busy || !stillOnLink()) return;
    const password = String(
      new FormData(e.currentTarget).get("password") ?? "",
    );
    setBusy(true);
    setError("");
    try {
      const result = await finishSetup(token, password);
      if (!stillOnLink()) return;
      if (result.ok) {
        rememberVerifiedMode(null);
        location.replace(studioArrivalUrl());
        return;
      }
      if (result.verified) {
        setToken({ kind: "session" });
        rememberVerifiedMode(isRecovery ? "recovery" : "invite");
        history.replaceState(history.state, "", location.pathname);
        linkHash.current = "";
      }
      setError(result.error ?? "Please try again.");
    } catch {
      if (!stillOnLink()) return;
      setError(
        "We couldn’t save your password. Check your connection and try again.",
      );
    }
    setBusy(false);
  }
  return (
    <main
      id="main"
      className={
        "client-entry wrap " + (isRecovery ? "setup-recovery" : "setup-invite")
      }
    >
      <section
        className="client-signin setup-copy"
        aria-labelledby="setup-heading"
      >
        <p className="label">Client studio</p>
        <h1 id="setup-heading">
          {!ready ? (
            <>
              Your <em>studio.</em>
            </>
          ) : isRecovery ? (
            <>
              Reset your <em>password.</em>
            </>
          ) : token ? (
            <>
              Welcome to your <em>studio.</em>
            </>
          ) : (
            <>
              Open your <em>studio.</em>
            </>
          )}
        </h1>
        {ready && token ? (
          <>
            <p>
              {isRecovery
                ? "Choose a new password. Once you save it, your studio will open."
                : "Choose a password to open your projects, files, and messages from Jake."}
            </p>
            <form className="form-stack" onSubmit={submit}>
              <PasswordField
                fresh
                label={isRecovery ? "New password" : "Create a password"}
              />
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <button className="button ink" type="submit" disabled={busy}>
                {busy
                  ? "Opening your studio…"
                  : isRecovery
                    ? "Save new password"
                    : "Open my studio"}
              </button>
            </form>
          </>
        ) : (
          <p role="status">{ready ? error : "Opening your link…"}</p>
        )}
        {ready && (
          <div className="setup-links">
            <Link className="text-link" href="/portal/login">
              Back to sign in
            </Link>
            {(!token || error) && (
              <a className="text-link" href={"mailto:" + studioEmail}>
                Ask Jake for a new link
              </a>
            )}
          </div>
        )}
      </section>
      {isRecovery && (
        <figure className="client-print recovery-print">
          <img
            src="/media/work-rooftop.webp"
            width="960"
            height="715"
            alt="An aerial view from the Commercial Air Systems shoot"
          />
          <figcaption>
            <span>Commercial Air Systems</span>
            <span>Studio J</span>
          </figcaption>
        </figure>
      )}
    </main>
  );
}
