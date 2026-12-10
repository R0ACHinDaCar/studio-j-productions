"use client";
import { useState } from "react";
const errors: Record<string, string> = {
  denied: "Check the link and project password with Jake.",
  limited: "Too many attempts. Please try again in ten minutes.",
  unavailable: "The project is temporarily unavailable. Try again shortly.",
};
export function PasswordGate({
  token,
  notice,
}: {
  token: string;
  notice?: string;
}) {
  const [visible, setVisible] = useState(false);
  const error = notice && Object.hasOwn(errors, notice) ? errors[notice] : "";
  return (
    <main id="main" className="auth-main">
      <section className="auth-box">
        <p className="label">Private project</p>
        <h1>Open your project.</h1>
        <p>Enter the project password Jake shared with you.</p>
        <form
          className="form-stack"
          action={"/p/" + encodeURIComponent(token) + "/access"}
          method="post"
        >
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
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="auth-submit">View project</button>
        </form>
      </section>
    </main>
  );
}
