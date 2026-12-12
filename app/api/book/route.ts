import { customService, readCustomBrief } from "@/lib/custom-brief";
import { inquirySubjects, projectTypesFor } from "@/lib/project-types";
import { createClient } from "@supabase/supabase-js";
import { formats, upgrades } from "@/lib/studio";
import { holidayReel, holidayRequest } from "@/lib/holiday-reel";
import { todayInStudio } from "@/lib/project-dates";
import {
  aerialLabel,
  readAerial,
  projectEstimate,
  estimateSummary,
  pricingVersion,
} from "@/lib/estimate";

const clean = (value: unknown, limit: number) =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";
const validId =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length")) > 24_000)
    return fail("Your inquiry is too long.", 413);
  let body;
  try {
    const raw = await req.text();
    if (raw.length > 24_000) return fail("Your inquiry is too long.", 413);
    body = JSON.parse(raw);
  } catch {
    return fail("Please check the form and try again.", 400);
  }
  if (!body || typeof body !== "object")
    return fail("Please check the form and try again.", 400);
  if (body.website) return Response.json({ success: true });
  if (body.offer !== undefined && body.offer !== holidayReel.id)
    return fail(
      "This offer is unavailable. Visit the project builder for a current quote.",
      400,
    );
  const holiday =
    body.offer === holidayReel.id
      ? holidayRequest(body, todayInStudio())
      : null;
  if (holiday && "error" in holiday) return fail(holiday.error, holiday.status);
  const name = clean(body.name, 120),
    email = clean(body.email, 254).toLowerCase();
  const service = holiday ? "Promotional Content" : clean(body.service, 80),
    location = holiday ? holiday.location : clean(body.location, 250);
  if (
    !name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !location ||
    !inquirySubjects.some((s) => s.name === service)
  )
    return fail("Enter your name, email, service, and shoot location.", 400);
  const format = holiday
    ? "Vertical"
    : formats.includes(body.format)
      ? body.format
      : "";
  const extras = Array.isArray(body.upgrades)
    ? upgrades.filter((u) => body.upgrades.includes(u))
    : [];
  if (
    body.estimate &&
    typeof body.estimate === "object" &&
    body.estimate.pricingVersion !== pricingVersion
  )
    return fail(
      "The package prices have changed. Refresh this page and review your estimate before sending your brief.",
      409,
    );
  const estimate = projectEstimate(service, body.estimate);
  if (body.estimate !== undefined && !estimate)
    return fail("Check the coverage and package in your estimate.", 400);
  const id =
    typeof body.id === "string" && validId.test(body.id)
      ? body.id
      : crypto.randomUUID();
  const projectType = holiday ? holidayReel.type : clean(body.projectType, 80);
  if (
    !holiday &&
    body.projectType !== undefined &&
    (!projectTypesFor(service).includes(projectType) ||
      (estimate && (projectType === "Wedding") !== estimate.wedding))
  )
    return fail("Choose a project type for this service.", 400);
  const personalQuote = service === customService;
  const aerial = readAerial(
    personalQuote ? body.aerial : body.estimate?.aerial,
  );
  if (!aerial || (!personalQuote && body.aerial !== undefined))
    return fail("Choose one of the available aerial coverage options.", 400);
  if (personalQuote && aerial !== "none") extras.push(aerialLabel(aerial));
  const custom = personalQuote
    ? readCustomBrief(body.customBrief, projectType)
    : null;
  if (
    (personalQuote && (!custom || body.estimate !== undefined)) ||
    (!personalQuote && body.customBrief !== undefined)
  )
    return fail("Check your project details before requesting a quote.", 400);
  if (
    body.additionalRequest !== undefined &&
    (typeof body.additionalRequest !== "string" ||
      body.additionalRequest.length > 600)
  )
    return fail("Keep additional deliverables under 600 characters.", 400);
  const additionalRequest =
    personalQuote || holiday ? "" : clean(body.additionalRequest, 600);
  const direction = holiday ? "" : clean(body.direction, 100);
  const lead = {
    id,
    name,
    email,
    service,
    location,
    phone: clean(body.phone, 60) || null,
    date: (holiday ? holiday.date : clean(body.date, 40)) || null,
    details:
      clean(typeof body.notes === "string" ? body.notes : body.details, 4500) ||
      null,
    brief: {
      version: 1,
      projectType,
      direction,
      format,
      extras,
      ...(aerial !== "none" && { aerial }),
      tier: estimate?.tier,
      range: estimate?.range,
      coverage: custom?.coverage || estimate?.coverageLabel,
      deliverables: custom?.outputs || estimate?.deliverables,
      ...(custom && {
        quote: "Personal quote",
        request: custom.request,
        timing: custom.timing,
      }),
      ...(additionalRequest && { additionalRequest }),
      ...(holiday && {
        offer: holidayReel.id,
        businessName: holiday.business,
        reelFocus: holiday.focus,
        reelCta: holiday.cta,
        promotionSource: holiday.source,
        range: holidayReel.price,
        coverage: holidayReel.coverage,
        deliverables: holidayReel.deliverables,
      }),
    },
    budget:
      [
        custom && "Personal quote requested",
        holiday && holidayReel.type + " · " + holidayReel.price,
        estimate && "Planning estimate: " + estimateSummary(estimate),
        format && "Format: " + format,
        ...extras,
      ]
        .filter(Boolean)
        .join(" | ") || null,
  };
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );
  const { error } = await db.from("leads").insert(lead);
  if (error?.code === "23505") return Response.json({ success: true });
  if (error)
    return fail("Your inquiry couldn’t be saved. Please try again.", 503);
  if (process.env.RESEND_API_KEY && process.env.NOTIFICATION_EMAIL) {
    try {
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(7000),
        headers: {
          Authorization: "Bearer " + process.env.RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": "studio-inquiry-" + id,
        },
        body: JSON.stringify({
          from: "Studio J Productions <noreply@studiojproductions.net>",
          to: [process.env.NOTIFICATION_EMAIL],
          reply_to: email,
          subject:
            "New Studio J inquiry · " +
            (holiday ? holidayReel.type + " · " + holidayReel.price : service),
          text: [
            name,
            email,
            lead.phone,
            holiday && "Business: " + holiday.business,
            holiday && "Reel focus: " + holiday.focus,
            holiday?.cta && "Call to action: " + holiday.cta,
            holiday && "Inquiry source: " + holiday.source,
            [service, projectType].filter(Boolean).join(" · "),
            direction && "Creative direction: " + direction,
            location,
            lead.date,
            lead.budget,
            holiday &&
              [
                holidayReel.coverage,
                ...holidayReel.deliverables,
                "Booking request awaiting confirmation",
              ].join(" · "),
            custom?.outputs.length &&
              "Requested outputs: " + custom.outputs.join(" · "),
            custom?.request && "Project idea: " + custom.request,
            custom?.coverage && "Time on site: " + custom.coverage,
            custom?.timing && "Delivery timing: " + custom.timing,
            additionalRequest &&
              "Additional deliverables (quote separately): " +
                additionalRequest,
            lead.details,
          ]
            .filter(Boolean)
            .join("\n"),
        }),
      });
      if (!sent.ok)
        console.warn("Booking notification unavailable", sent.status);
    } catch {
      console.warn("Booking notification timed out");
    }
  }
  return Response.json({ success: true });
}
