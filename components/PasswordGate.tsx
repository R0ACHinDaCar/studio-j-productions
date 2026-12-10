"use client";
import { useActionState, useState } from "react";
import { unlock } from "@/app/p/[token]/actions";
export function PasswordGate({ token }: { token: string }) {
  const [state, action, busy] = useActionState(unlock.bind(null, token), {}),
    [visible, setVisible] = useState(false);
  return (
    <main id="main" className="auth-main">
      <section className="auth-box">
        <p className="label">Private project</p>
        <h1>Open your project.</h1>
        <p>Enter the project password Jake shared with you.</p>
        <form className="form-stack" action={action}>
          <label className="field">
            Project password
            <span className="password-wrap">
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          {state.error && (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          )}
          <button className="auth-submit" disabled={busy}>
            {busy ? "Opening…" : "View project"}
          </button>
        </form>
      </section>
    </main>
  );
}
