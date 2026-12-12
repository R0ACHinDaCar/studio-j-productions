"use client";
import Link from "@/components/RouteMotion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { formats, upgrades, studioEmail } from "@/lib/studio";
import {
  defaultProjectType,
  inquirySubjects,
  projectTypesFor,
} from "@/lib/project-types";
import {
  customService,
  customOutputs,
  emptyCustomBrief,
  undecidedOutput,
  type CustomBrief,
} from "@/lib/custom-brief";
import {
  aerialLabel,
  aerialOptions,
  type AerialLevel,
  packageNames,
  planningOptions,
  pricingVersion,
  projectEstimate,
} from "@/lib/estimate";
import { Icon } from "./Icon";

const treatments = {
  other: {
    label: "Other",
    question: "What kind of work is involved?",
    caption: "Shape a custom shoot.",
  },
  events: {
    label: "An event",
    question: "What kind of event?",
    caption: "Celebrate a moment.",
  },
  "promotional-content": {
    label: "A brand",
    question: "What are you promoting?",
    caption: "Introduce what you do.",
  },
  photography: {
    label: "A photo shoot",
    question: "What would you like photographed?",
    caption: "Make a still image count.",
  },
  sports: {
    label: "Sports",
    question: "What are we covering?",
    caption: "Follow an athlete or team.",
  },
};
type Subject = keyof typeof treatments;
const moods = ["Cinematic", "High energy", "Candid", "Find it together"];
const packageSteps = ["Subject", "Shoot", "Estimate", "Handoff"];
const customSteps = ["Subject", "Details", "Handoff"];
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

function PrintLine({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const line = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const outer = line.current;
    const inner = content.current;
    if (!outer || !inner || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      outer.style.setProperty("--line-height", entry.contentRect.height + "px");
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);
  return (
    <div className={className + " print-line"} ref={line}>
      <div className="print-line-content" ref={content}>
        {children}
      </div>
    </div>
  );
}

function ProjectPrint({
  subject,
  projectType,
  mood,
  format,
  name,
  sent,
}: {
  subject?: Subject;
  projectType: string;
  mood: string;
  format: string;
  name: string;
  sent: boolean;
}) {
  const title =
    projectType === "Wedding" ? "Wedding film" : projectType || "Your project";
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
        <PrintLine className="print-type">
          <span key={title}>
            {title}
            <em>.</em>
          </span>
        </PrintLine>
        <PrintLine className="print-credit">
          <span>{name.trim() ? `For ${name.trim()}` : "Studio copy"}</span>
          <span>{sent ? "Sent to Jake" : `${direction} / ${orientation}`}</span>
        </PrintLine>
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
  const [projectType, setProjectType] = useState(
    initialWedding && initialService === "Events"
      ? "Wedding"
      : defaultProjectType(initialService),
  );
  const custom = service === customService;
  const steps = custom ? customSteps : packageSteps;
  const handoff = steps.length - 1;
  const [customBrief, setCustomBrief] = useState<CustomBrief>(emptyCustomBrief);
  const [additionalRequest, setAdditionalRequest] = useState("");
  const wedding = service === "Events" && projectType === "Wedding";
  const [shootHours, setShootHours] = useState<number | null>(null);
  const [shootDelivery, setShootDelivery] = useState("");
  const [aerial, setAerial] = useState<AerialLevel>("none");
  const [tier, setTier] = useState<(typeof packageNames)[number]>("Essential");
  const [mood, setMood] = useState("Find it together");
  const [format, setFormat] = useState("Not sure yet");
  const [extras, setExtras] = useState<string[]>([]);
  const [contact, setContact] = useState(starter);
  const [directionOpen, setDirectionOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = useRef("");
  const sending = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);
  const stepPanel = useRef<HTMLDivElement>(null);
  const previousHeight = useRef<number | null>(null);
  const [backwards, setBackwards] = useState(false);
  const subject = inquirySubjects.find((item) => item.name === service)?.id;
  const options = planningOptions(service, wedding);
  const hours = shootHours ?? options?.hours ?? 1;
  const delivery = shootDelivery || options?.deliveries[0] || "";
  const plan = { pricingVersion, wedding, hours, delivery, tier, aerial };
  const estimate = projectEstimate(service, plan);
  const savedPlans = useRef(
    new Map<
      string,
      {
        hours: number | null;
        delivery: string;
        tier: typeof tier;
        aerial: AerialLevel;
      }
    >(),
  );
  const savedTypes = useRef(new Map<string, string>());
  function chooseSubject(
    next: string,
    type = savedTypes.current.get(next) ?? defaultProjectType(next),
  ) {
    if (service) savedTypes.current.set(service, projectType);
    if (service && next !== service)
      previousHeight.current =
        stepPanel.current?.getBoundingClientRect().height ?? null;
    const planKey = wedding ? "Wedding" : service;
    const nextKey = next === "Events" && type === "Wedding" ? "Wedding" : next;
    if (planKey !== nextKey) {
      savedPlans.current.set(planKey, {
        hours: shootHours,
        delivery: shootDelivery,
        tier,
        aerial,
      });
      const saved = savedPlans.current.get(nextKey);
      setShootHours(saved?.hours ?? null);
      setShootDelivery(saved?.delivery ?? "");
      setTier(saved?.tier ?? "Essential");
      setAerial(saved?.aerial ?? "none");
    }
    if (next === customService) {
      const choices = customOutputs(type);
      setCustomBrief((previous) => ({
        ...previous,
        outputs: previous.outputs.filter((output) => choices.includes(output)),
      }));
    }
    setService(next);
    setProjectType(type);
  }
  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    title.current?.focus({ preventScroll: true });
    if (title.current && title.current.getBoundingClientRect().top < 80)
      title.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step, done]);
  useLayoutEffect(() => {
    const before = previousHeight.current;
    previousHeight.current = null;
    const panel = stepPanel.current;
    if (
      before == null ||
      !panel?.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const after = panel.getBoundingClientRect().height;
    if (Math.abs(after - before) < 1) return;
    const change = panel.animate(
      [{ height: before + "px" }, { height: after + "px" }],
      {
        duration: 350,
        easing: "cubic-bezier(.22,.8,.22,1)",
      },
    );
    return () => change.cancel();
  }, [step, service]);
  function move(to: number) {
    previousHeight.current =
      stepPanel.current?.getBoundingClientRect().height ?? null;
    setBackwards(to < step);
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
    if (
      step === 1 &&
      custom &&
      !customBrief.outputs.length &&
      !customBrief.request.trim()
    ) {
      setError(
        "Choose an output, select “Help me choose,” or tell Jake what you have in mind.",
      );
      return;
    }
    if (step < handoff) {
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
          direction: mood === "Find it together" ? "" : mood,
          notes: contact.details.trim(),
          details: [direction, contact.details.trim()]
            .filter(Boolean)
            .join("\n\n"),
          service,
          ...(custom
            ? { customBrief, aerial }
            : { estimate: plan, additionalRequest }),
          projectType,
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
        projectType={
          custom && projectType === "Still exploring"
            ? "Custom project"
            : projectType
        }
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
            <div className="brief-step-panel" ref={stepPanel}>
              <div className="brief-step" key={step} data-backwards={backwards}>
                <h1 tabIndex={-1} ref={title}>
                  {step === 0 ? (
                    <>
                      What are we <em>making?</em>
                    </>
                  ) : step === 1 && custom ? (
                    <>
                      Shape your <em>shoot.</em>
                    </>
                  ) : step === 1 ? (
                    <>
                      What’s the <em>shoot?</em>
                    </>
                  ) : !custom && step === 2 ? (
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
                      {inquirySubjects.map(({ id, name }) => (
                        <label
                          key={id}
                          className={
                            id === "other"
                              ? "brief-choice brief-choice-other"
                              : "brief-choice"
                          }
                        >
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
                    <div
                      className="brief-type-reveal"
                      data-open={Boolean(subject)}
                    >
                      <div>
                        {subject && (
                          <div className="brief-type-options" key={subject}>
                            <ChoiceRow
                              legend={treatments[subject].question}
                              name="projectType"
                              choices={projectTypesFor(service)}
                              value={projectType}
                              select={(type) => chooseSubject(service, type)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
                {step === 1 && custom && (
                  <>
                    <p className="brief-intro">
                      Pick what you’d like back, or describe something
                      different.
                    </p>
                    <fieldset className="brief-options">
                      <legend>What would you like to receive?</legend>
                      <div>
                        {customOutputs(projectType).map((output) => (
                          <label className="brief-pill" key={output}>
                            <input
                              type="checkbox"
                              name="customOutput"
                              value={output}
                              checked={customBrief.outputs.includes(output)}
                              onChange={(event) => {
                                const checked = event.target.checked;
                                setCustomBrief((previous) => {
                                  let outputs = previous.outputs.filter(
                                    (item) =>
                                      item !== output &&
                                      (!checked || item !== undecidedOutput),
                                  );
                                  if (checked)
                                    outputs =
                                      output === undecidedOutput
                                        ? [output]
                                        : [...outputs, output];
                                  return { ...previous, outputs };
                                });
                                setError("");
                              }}
                            />
                            <span>{output}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <label className="field">
                      What do you have in mind?
                      <textarea
                        name="customRequest"
                        rows={2}
                        maxLength={1200}
                        placeholder="For example, a short film and a set of portraits for our album release"
                        value={customBrief.request}
                        onChange={(e) => {
                          setCustomBrief({
                            ...customBrief,
                            request: e.target.value,
                          });
                          setError("");
                        }}
                      />
                    </label>
                    <div className="two-fields custom-timing">
                      <label className="field">
                        Time on site (optional)
                        <input
                          name="customCoverage"
                          maxLength={160}
                          placeholder="e.g. Two afternoons"
                          value={customBrief.coverage}
                          onChange={(e) =>
                            setCustomBrief({
                              ...customBrief,
                              coverage: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label className="field">
                        When do you need it? (optional)
                        <input
                          name="customTiming"
                          maxLength={160}
                          placeholder="e.g. By early June"
                          value={customBrief.timing}
                          onChange={(e) =>
                            setCustomBrief({
                              ...customBrief,
                              timing: e.target.value,
                            })
                          }
                        />
                      </label>
                    </div>
                  </>
                )}
                {step === 1 && options && (
                  <>
                    <p className="brief-intro">
                      A rough idea is enough. Jake can fine-tune the details
                      with you.
                    </p>
                    <ChoiceRow
                      legend={
                        wedding
                          ? "How many hours on your wedding day?"
                          : "How much time on site?"
                      }
                      name="hours"
                      choices={options.coverageChoices.map(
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
                    <label className="field">
                      Additional deliverables (optional)
                      <input
                        name="additionalRequest"
                        maxLength={600}
                        value={additionalRequest}
                        onChange={(e) => setAdditionalRequest(e.target.value)}
                        placeholder={
                          wedding
                            ? "e.g. Add a photo gallery to our wedding film"
                            : "e.g. Extra photos or another cut of the film"
                        }
                      />
                      <small>Jake quotes custom additions separately.</small>
                    </label>
                  </>
                )}
                {step === 1 && (options || custom) && (
                  <label className="field brief-aerial">
                    Aerial coverage (optional)
                    <select
                      name="aerial"
                      value={aerial}
                      onChange={(event) =>
                        setAerial(event.currentTarget.value as AerialLevel)
                      }
                    >
                      {(Object.keys(aerialOptions) as AerialLevel[]).map(
                        (level) => (
                          <option key={level} value={level}>
                            {aerialLabel(level)}
                          </option>
                        ),
                      )}
                    </select>
                    <small>
                      Standard adds a few establishing shots of one location.
                      Extended adds a planned sequence or a wider set of aerial
                      photos from several angles. Jake confirms site access and
                      weather.
                    </small>
                  </label>
                )}
                {step === 1 && (options || custom) && (
                  <details
                    className="extra-fields brief-direction"
                    open={directionOpen}
                    onToggle={(event) =>
                      setDirectionOpen(event.currentTarget.open)
                    }
                  >
                    <summary>
                      Set a creative direction{" "}
                      <span className="optional">(optional)</span>
                    </summary>
                    <div className="brief-disclosure">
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
                    </div>
                  </details>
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
                                {option.coverageLabel} ·{" "}
                                {option.deliverables.join(" · ")}
                              </small>
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                    <p className="estimate-note">
                      Planning ranges in USD include shooting and editing. Jake
                      confirms the final quote with you.{" "}
                      {additionalRequest.trim() &&
                        "Jake will quote your additional deliverables separately. "}
                      {estimate.storagePossible &&
                        "Full-day ranges allow for a $50–$100 storage fee if the shoot generates a lot of footage."}
                    </p>
                  </>
                )}
                {step === handoff && (custom || estimate) && (
                  <>
                    <p className="brief-intro">
                      {custom
                        ? "Jake will follow up with a personal quote based on your shoot and deliverables."
                        : estimate?.tier +
                          " · " +
                          estimate?.range +
                          " estimated. Where should Jake follow up?"}
                      {custom &&
                        aerial !== "none" &&
                        " Requested add-on: " + aerialLabel(aerial) + "."}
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
                      <details
                        className="extra-fields"
                        open={detailsOpen}
                        onToggle={(event) =>
                          setDetailsOpen(event.currentTarget.open)
                        }
                      >
                        <summary>
                          Add shoot details{" "}
                          <span className="optional">(optional)</span>
                        </summary>
                        <div className="brief-disclosure">
                          <div className="form-stack">
                            <label className="field">
                              Location
                              <input
                                name="location"
                                maxLength={250}
                                placeholder="City or venue"
                                value={contact.location}
                                onChange={(e) =>
                                  edit("location", e.target.value)
                                }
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
                                onChange={(e) =>
                                  edit("details", e.target.value)
                                }
                              />
                            </label>
                            <fieldset className="checklist">
                              <legend>
                                Ask about add-ons (quoted separately)
                              </legend>
                              {upgrades
                                .filter(
                                  (item) => item !== "Full Day of Filming",
                                )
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
                        </div>
                      </details>
                    </div>
                  </>
                )}
              </div>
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
