"use client";
import { useId, useState } from "react";

export function PasswordField({
  fresh = false,
  label = "Password",
  invalid = false,
  descriptionId,
}: {
  fresh?: boolean;
  label?: string;
  invalid?: boolean;
  descriptionId?: string;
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
          aria-invalid={invalid || undefined}
          aria-describedby={descriptionId ?? (fresh ? "pw-help" : undefined)}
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
