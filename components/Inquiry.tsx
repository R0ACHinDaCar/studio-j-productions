"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { services, formats, upgrades, studioEmail } from "@/lib/studio";
import { Icon } from "./Icon";
export function Inquiry({ initialService }: { initialService: string }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = useRef("");
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    key.current ||= crypto.randomUUID();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(form),
          upgrades: form.getAll("upgrades"),
          id: key.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Please try again.");
      else setDone(true);
    } catch {
      setError("Your connection was interrupted. You can submit again.");
    }
    setBusy(false);
  }
  if (done)
    return (
      <section className="form-panel success-panel" role="status">
        <span className="success-icon">
          <Icon name="check" size={26} />
        </span>
        <h2>Inquiry received.</h2>
        <p>
          Jake has your project details and will be in touch to talk about the
          shoot.
        </p>
        <Link className="text-link" href="/work">
          Explore the portfolio
        </Link>
      </section>
    );
  return (
    <form className="form-panel form-stack" onSubmit={send}>
      <div className="two-fields">
        <label className="field">
          Your name
          <input name="name" autoComplete="name" required maxLength={120} />
        </label>
        <label className="field">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={254}
          />
        </label>
      </div>
      <label className="field">
        What are you planning?
        <select name="service" defaultValue={initialService} required>
          <option value="" disabled>
            Choose a service
          </option>
          {services.map((s) => (
            <option key={s.id}>{s.name}</option>
          ))}
        </select>
      </label>
      <label className="field">
        Shoot location
        <input
          name="location"
          required
          maxLength={250}
          placeholder="City or venue"
        />
      </label>
      <label className="field">
        Project details <span className="optional">Optional</span>
        <textarea
          name="details"
          rows={3}
          maxLength={4500}
          placeholder="Tell Jake a little about the shoot."
        />
      </label>
      <details className="extra-fields">
        <summary>Add a date, phone number, or production details</summary>
        <div className="form-stack">
          <div className="two-fields">
            <label className="field">
              Shoot date
              <input name="date" type="date" />
            </label>
            <label className="field">
              Phone
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={60}
              />
            </label>
          </div>
          <label className="field">
            Delivery format
            <select name="format" defaultValue="">
              <option value="">Choose a format</option>
              {formats.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <fieldset className="checklist">
            <legend>Production add-ons</legend>
            {upgrades.map((u) => (
              <label key={u}>
                <input type="checkbox" name="upgrades" value={u} />
                {u}
              </label>
            ))}
          </fieldset>
        </div>
      </details>
      <div hidden aria-hidden="true">
        <input
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-label="Website"
        />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error} You can also{" "}
          <a href={"mailto:" + studioEmail}>contact Jake directly</a>.
        </p>
      )}
      <button className="button ink form-primary" disabled={busy}>
        {busy ? "Sending…" : "Send inquiry"}
      </button>
    </form>
  );
}
