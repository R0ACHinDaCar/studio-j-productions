"use client";
import Link from "@/components/RouteMotion";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { services, formats, upgrades, studioEmail } from "@/lib/studio";
import {
  coverageChoices,
  packageNames,
  planningOptions,
  projectEstimate,
} from "@/lib/estimate";
import { Icon } from "./Icon";

const treatments = {
  events: {
    label: "An event",
    title: "Event story",
    caption: "Celebrate a moment.",
  },
  "promotional-content": {
    label: "A brand",
    title: "Brand story",
    caption: "Introduce what you do.",
  },
  photography: {
    label: "A photo shoot",
    title: "Photo series",
    caption: "Make a still image count.",
  },
  sports: { label: "A game", title: "Game day", caption: "Catch the action." },
};
type Subject = keyof typeof treatments;
const moods = ["Cinematic", "High energy", "Candid", "Find it together"];
const steps = ["Subject", "Shoot", "Estimate", "Handoff"];
const starter = {
  name: "",
  email: "",
  location: "",
  phone: "",
  date: "",
  details: "",
};

function PrintArt({ version }: { version: Subject | "open" }) {
  return (
    <span className={`print-art art-${version}`} aria-hidden="true">
      {Array.from({ length: 19 }, (_, i) => (
        <i key={i} style={{ "--ring": i } as React.CSSProperties} />
      ))}
    </span>
  );
}

function ProjectPrint({
  subject,
  wedding,
  mood,
  format,
  name,
  sent,
}: {
  subject?: Subject;
  wedding: boolean;
  mood: string;
  format: string;
  name: string;
  sent: boolean;
}) {
  const title = wedding
    ? "Wedding film"
    : subject
      ? treatments[subject].title
      : "Your project";
  const direction = mood === "Find it together" ? "Open direction" : mood;
  const orientation = format === "Not sure yet" ? "Open format" : format;
  return (
    <figure
      className="print-stage"
      aria-label={`Your project brief. ${title}. ${direction}. ${orientation}.`}
    >
      <div
        className={`brief-print print-${subject ?? "open"}`}
        data-direction={mood}
        data-format={format}
      >
        <div className="print-mast">
          <span>Studio J Productions</span>
          <span>Creative brief</span>
        </div>
        <div className="print-plate">
          <PrintArt version={subject || "open"} />
          <div className="print-rule" aria-hidden="true" />
        </div>
        <div className="print-type" key={subject}>
          {title}
          <em>.</em>
        </div>
        <div className="print-credit">
          <span>{name.trim() ? `For ${name.trim()}` : "Studio copy"}</span>
          <span>{sent ? "Sent to Jake" : `${direction} / ${orientation}`}</span>
        </div>
      </div>
    </figure>
  );
}

function ChoiceRow({
  legend,
  name,
  choices,
  value,
  select,
}: {
  legend: string;
  name: string;
  choices: readonly string[];
  value: string;
  select: (value: string) => void;
}) {
  return (
    <fieldset className="brief-options">
      <legend>{legend}</legend>
      <div>
        {choices.map((choice) => (
          <label key={choice} className="brief-pill">
            <input
              name={name}
              type="radio"
              value={choice}
              checked={value === choice}
              onChange={() => select(choice)}
            />
            <span>{choice}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Inquiry({
  initialService,
  initialWedding = false,
}: {
  initialService: string;
  initialWedding?: boolean;
}) {
  const [step, setStep] = useState(0);
  const [service, setService] = useState(initialService);
  const [wedding, setWedding] = useState(
    initialWedding && initialService === "Events",
  );
  const [shootHours, setShootHours] = useState<number | null>(null);
  const [shootDelivery, setShootDelivery] = useState("");
  const [tier, setTier] = useState<(typeof packageNames)[number]>("Essential");
  const [mood, setMood] = useState("Find it together");
  const [format, setFormat] = useState("Not sure yet");
  const [extras, setExtras] = useState<string[]>([]);
  const [contact, setContact] = useState(starter);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = useRef("");
  const sending = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);
  const subject = services.find((item) => item.name === service)?.id;
  const options = planningOptions(service, wedding);
  const hours = shootHours ?? options?.hours ?? 1;
  const delivery = shootDelivery || options?.deliveries[0] || "";
  const plan = { wedding, hours, delivery, tier };
  const estimate = projectEstimate(service, plan);
  function chooseSubject(next: string, isWedding = false) {
    setService(next);
    setWedding(isWedding);
    setShootHours(null);
    setShootDelivery("");
    setTier("Essential");
  }
  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    title.current?.focus({ preventScroll: true });
    if (title.current && title.current.getBoundingClientRect().top < 80)
      title.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step, done]);
  function move(to: number) {
    setError("");
    shouldFocus.current = true;
    setStep(to);
  }
  function edit(field: keyof typeof starter, value: string) {
    setContact((previous) => ({ ...previous, [field]: value }));
  }
  async function advance(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    if (step < steps.length - 1) {
      move(step + 1);
      return;
    }
    const form = new FormData(e.currentTarget);
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      key.current ||= crypto.randomUUID();
      const direction =
        mood !== "Find it together" ? `Creative direction: ${mood}.` : "";
      const response = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contact,
          location: contact.location.trim() || "To be decided",
          details: [direction, contact.details.trim()]
            .filter(Boolean)
            .join("\n\n"),
          service,
          estimate: plan,
          format,
          upgrades: extras,
          website: form.get("website"),
          id: key.current,
        }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        shouldFocus.current = true;
        setDone(true);
      } else {
        setError(data.error || "Your brief couldn’t be sent. Try again.");
      }
    } catch {
      setError(
        "Your brief is still here. Check your connection and try again.",
      );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="brief-desk">
      <ProjectPrint
        subject={subject}
        wedding={wedding}
        mood={mood}
        format={format}
        name={contact.name}
        sent={done}
      />
      <section className="brief-controls" aria-label="Build your project brief">
        {done ? (
          <div className="brief-finish">
            <span className="success-icon">
              <Icon name="check" size={24} />
            </span>
            <p className="label">Brief delivered</p>
            <h1 tabIndex={-1} ref={title}>
              It’s in <em>Jake’s hands.</em>
            </h1>
            <p>
              Jake will follow up at <strong>{contact.email.trim()}</strong> to
              plan the next step with you.
            </p>
            <Link href="/work" className="button ink">
              Explore the work
            </Link>
          </div>
        ) : (
          <form onSubmit={advance}>
            <ol className="brief-progress" aria-label="Brief progress">
              {steps.map((label, i) => (
                <li
                  key={label}
                  aria-current={step === i ? "step" : undefined}
                  data-complete={i < step}
                >
                  {label}
                </li>
              ))}
            </ol>
            <div className="brief-step" key={step}>
              <h1 tabIndex={-1} ref={title}>
                {step === 0 ? (
                  <>
                    What are we <em>making?</em>
                  </>
                ) : step === 1 ? (
                  <>
                    What’s the <em>shoot?</em>
                  </>
                ) : step === 2 ? (
                  <>
                    Your <em>estimate.</em>
                  </>
                ) : (
                  <>
                    Who’s it <em>for?</em>
                  </>
                )}
              </h1>
              {step === 0 && (
                <>
                  <p className="brief-intro">
                    Pick a subject to start shaping your brief.
                  </p>
                  <fieldset className="brief-subjects">
                    <legend className="sr-only">Choose your subject</legend>
                    {services.map(({ id, name }) => (
                      <label key={id} className="brief-choice">
                        <input
                          type="radio"
                          name="service"
                          value={name}
                          checked={name === service}
                          onChange={() => chooseSubject(name)}
                          required
                        />
                        <span
                          className={`brief-tile tile-${id}`}
                          aria-hidden="true"
                        >
                          <PrintArt version={id} />
                        </span>
                        <span className="brief-choice-copy">
                          <b>{treatments[id].label}</b>
                          <small>{treatments[id].caption}</small>
                        </span>
                        <span className="choice-dot" aria-hidden="true" />
                      </label>
                    ))}
                  </fieldset>
                  {service === "Events" && (
                    <ChoiceRow
                      legend="What kind of event?"
                      name="occasion"
                      choices={["Celebration or event", "Wedding"]}
                      value={wedding ? "Wedding" : "Celebration or event"}
                      select={(kind) =>
                        chooseSubject("Events", kind === "Wedding")
                      }
                    />
                  )}
                </>
              )}
              {step === 1 && options && (
                <>
                  <p className="brief-intro">
                    A rough idea is enough. Jake can fine-tune the details with
                    you.
                  </p>
                  <ChoiceRow
                    legend="How much time on site?"
                    name="hours"
                    choices={coverageChoices.map(
                      (n) => n + (n === 1 ? " hour" : " hours"),
                    )}
                    value={hours + (hours === 1 ? " hour" : " hours")}
                    select={(value) => setShootHours(parseInt(value, 10))}
                  />
                  <ChoiceRow
                    legend="What would you like to take home?"
                    name="delivery"
                    choices={options.deliveries}
                    value={delivery}
                    select={setShootDelivery}
                  />
                  <details className="extra-fields brief-direction">
                    <summary>
                      Set a creative direction{" "}
                      <span className="optional">(optional)</span>
                    </summary>
                    <ChoiceRow
                      legend="Mood"
                      name="mood"
                      choices={moods}
                      value={mood}
                      select={setMood}
                    />
                    <ChoiceRow
                      legend="Final format"
                      name="format"
                      choices={formats}
                      value={format}
                      select={setFormat}
                    />
                  </details>
                </>
              )}
              {step === 2 && estimate && (
                <>
                  <p className="brief-intro">
                    Choose the version you’d like Jake to quote.
                  </p>
                  <fieldset className="estimate-options">
                    <legend className="sr-only">
                      Choose a project package
                    </legend>
                    {packageNames.map((name) => {
                      const option = projectEstimate(service, {
                        ...plan,
                        tier: name,
                      })!;
                      return (
                        <label key={name} className="estimate-option">
                          <input
                            type="radio"
                            name="package"
                            value={name}
                            checked={name === tier}
                            onChange={() => setTier(name)}
                          />
                          <span>
                            <span className="estimate-head">
                              <strong>{name}</strong>
                              <b>{option.range}</b>
                            </span>
                            <small>
                              {option.coverage}{" "}
                              {option.coverage === 1 ? "hour" : "hours"} on site
                              · {option.deliverables.join(" · ")}
                            </small>
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>
                  <p className="estimate-note">
                    Planning ranges in USD include shooting and editing. Jake
                    confirms the final quote with you.{" "}
                    {hours >= 8 &&
                      "Full-day ranges allow for a $50–$100 storage fee if the shoot generates a lot of footage."}
                  </p>
                </>
              )}
              {step === 3 && estimate && (
                <>
                  <p className="brief-intro">
                    {estimate.tier} · {estimate.range} estimated. Where should
                    Jake follow up?
                  </p>
                  <div className="form-stack">
                    <div className="two-fields">
                      <label className="field">
                        Your name
                        <input
                          required
                          autoComplete="name"
                          name="name"
                          maxLength={120}
                          value={contact.name}
                          onChange={(e) => edit("name", e.target.value)}
                        />
                      </label>
                      <label className="field">
                        Email
                        <input
                          required
                          type="email"
                          autoComplete="email"
                          name="email"
                          maxLength={254}
                          value={contact.email}
                          onChange={(e) => edit("email", e.target.value)}
                        />
                      </label>
                    </div>
                    <label className="field">
                      Phone number (optional)
                      <input
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={60}
                        value={contact.phone}
                        onChange={(e) => edit("phone", e.target.value)}
                      />
                    </label>
                    <details className="extra-fields">
                      <summary>
                        Add shoot details{" "}
                        <span className="optional">(optional)</span>
                      </summary>
                      <div className="form-stack">
                        <label className="field">
                          Location
                          <input
                            name="location"
                            maxLength={250}
                            placeholder="City or venue"
                            value={contact.location}
                            onChange={(e) => edit("location", e.target.value)}
                          />
                        </label>
                        <div className="two-fields">
                          <label className="field">
                            Shoot date
                            <input
                              type="date"
                              name="date"
                              value={contact.date}
                              onChange={(e) => edit("date", e.target.value)}
                            />
                          </label>
                        </div>
                        <label className="field">
                          Anything Jake should know?
                          <textarea
                            rows={3}
                            name="details"
                            maxLength={4400}
                            value={contact.details}
                            onChange={(e) => edit("details", e.target.value)}
                          />
                        </label>
                        <fieldset className="checklist">
                          <legend>Ask about add-ons (quoted separately)</legend>
                          {upgrades
                            .filter((item) => item !== "Full Day of Filming")
                            .map((item) => (
                              <label key={item}>
                                <input
                                  type="checkbox"
                                  checked={extras.includes(item)}
                                  onChange={(e) =>
                                    setExtras(
                                      e.target.checked
                                        ? [...extras, item]
                                        : extras.filter(
                                            (extra) => extra !== item,
                                          ),
                                    )
                                  }
                                />
                                {item}
                              </label>
                            ))}
                        </fieldset>
                      </div>
                    </details>
                  </div>
                </>
              )}
            </div>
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
                <a href={"mailto:" + studioEmail}>email Jake</a>.
              </p>
            )}
            <div className="brief-actions">
              {step > 0 && (
                <button
                  type="button"
                  className="brief-back"
                  disabled={busy}
                  onClick={() => move(step - 1)}
                >
                  Back
                </button>
              )}
              <button className="button ink" disabled={busy}>
                {step < steps.length - 1
                  ? "Continue"
                  : busy
                    ? "Sending…"
                    : "Send my brief"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
