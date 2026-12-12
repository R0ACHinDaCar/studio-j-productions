"use client";

import Link from "@/components/RouteMotion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { holidayReel, reelMarkets, reelSources } from "@/lib/holiday-reel";
import { studioEmail } from "@/lib/studio";

export function HolidayReelForm({
  today,
  source,
}: {
  today: string;
  source: string;
}) {
  const router = useRouter();
  const markets = reelMarkets(today);
  const [area, setArea] = useState<string>(
    markets.length === 1 ? markets[0].name : "",
  );
  const market = markets.find((item) => item.name === area);
  const [date, setDate] = useState("");
  const [step, setStep] = useState(0);
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [closed, setClosed] = useState(false);
  const [recipient, setRecipient] = useState("");
  const submitting = useRef(false);
  const requestId = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current || recipient || closed)
      heading.current?.focus({ preventScroll: true });
  }, [step, recipient, closed]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (step === 0) {
      moved.current = true;
      setStep(1);
      return;
    }
    const data = new FormData(event.currentTarget);
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      requestId.current ||= crypto.randomUUID();
      const response = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(data),
          id: requestId.current,
          offer: holidayReel.id,
          localBusiness: Boolean(market),
          source: source || data.get("source"),
        }),
      });
      const result = await response.json();
      if (response.status === 410) {
        setClosed(true);
        router.refresh();
      } else if (!response.ok || !result.success)
        setError(result.error || "Your request couldn’t be saved. Try again.");
      else setRecipient(String(data.get("email")).trim());
    } catch {
      setError(
        "Your details are still here. Check your connection and try again.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (closed)
    return (
      <div className="holiday-receipt">
        <h2 ref={heading} tabIndex={-1}>
          The winter offer has ended.
        </h2>
        <p>You can still plan a promotional reel with Jake.</p>
        <Link className="button ink" href="/book?service=Promotional%20Content">
          Build a project
        </Link>
      </div>
    );
  if (recipient)
    return (
      <div className="holiday-receipt">
        <h2 ref={heading} tabIndex={-1}>
          Request received.
        </h2>
        <p>
          Jake will follow up at <strong>{recipient}</strong>. Your shoot is
          booked once Jake confirms the location and date with you.
        </p>
        <Link className="text-link" href="/work">
          Explore the work
        </Link>
      </div>
    );
  return (
    <form className="form-stack holiday-form" onSubmit={send}>
      <p className="label">Step {step + 1} of 2</p>
      <h2 ref={heading} tabIndex={-1}>
        {step === 0 ? "Shape your reel." : "Plan your shoot."}
      </h2>
      <section hidden={step !== 0} className="holiday-step">
        <fieldset className="reel-focus">
          <legend>What would you like to feature?</legend>
          <div>
            {holidayReel.focuses.map((choice) => (
              <label key={choice}>
                <input
                  type="radio"
                  name="focus"
                  value={choice}
                  checked={choice === focus}
                  onChange={() => setFocus(choice)}
                  required
                />
                <span>{choice}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          What should viewers do next?{" "}
          <span className="optional">(optional)</span>
          <input
            name="cta"
            maxLength={220}
            placeholder="e.g. Visit our shop or book a table"
          />
        </label>
      </section>
      <fieldset
        className="holiday-step"
        hidden={step !== 1}
        disabled={step !== 1}
      >
        <legend className="sr-only">Business and contact details</legend>
        <div className="two-fields">
          <label className="field">
            Your name
            <input name="name" autoComplete="name" maxLength={120} required />
          </label>
          <label className="field">
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
        </div>
        <label className="field">
          Business name
          <input
            name="businessName"
            autoComplete="organization"
            maxLength={150}
            required
          />
        </label>
        <label className="field">
          My business and shoot are in
          <select
            name="area"
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setDate("");
            }}
            required
          >
            <option value="" disabled>
              Select an area
            </option>
            {markets.map((item) => (
              <option key={item.name} value={item.name}>
                {item.label} · {item.dates}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Shoot address
          <input
            name="location"
            autoComplete="street-address"
            placeholder="Street address or venue and street"
            minLength={3}
            maxLength={200}
            required
          />
        </label>
        <details className="extra-fields">
          <summary>
            Add a preferred date or more details{" "}
            <span className="optional">(optional)</span>
          </summary>
          <div className="form-stack">
            <label className="field">
              Preferred shoot date
              <input
                name="date"
                type="date"
                disabled={!market}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                min={market && (today > market.start ? today : market.start)}
                max={market?.end}
              />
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
            <label className="field">
              Anything else Jake should know?
              <textarea name="notes" maxLength={2000} rows={2} />
            </label>
            {!source && (
              <label className="field">
                Where did you hear about this reel?
                <select name="source" defaultValue="">
                  <option value="">Choose if you like</option>
                  {reelSources.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </details>
      </fieldset>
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
          {error} You can also <a href={"mailto:" + studioEmail}>email Jake</a>.
        </p>
      )}
      <div className="winter-actions">
        {step === 1 && (
          <button
            type="button"
            className="text-link"
            disabled={busy}
            onClick={() => {
              setError("");
              setStep(0);
            }}
          >
            Back
          </button>
        )}
        <button className="button ink" disabled={busy}>
          {busy
            ? "Sending…"
            : step === 0
              ? "Continue"
              : "Request the $125 reel"}
        </button>
      </div>
      {step === 1 && (
        <p className="fine">
          Jake will confirm availability and the shoot time by email.
        </p>
      )}
    </form>
  );
}
