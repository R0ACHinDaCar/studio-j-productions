import type { Lead } from "./studio";

const asText = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";
const asList = (value: unknown) =>
  Array.isArray(value) ? value.map(asText).filter(Boolean) : [];

export function inquiryBrief(lead: Lead) {
  const raw = lead.brief;
  if (raw && typeof raw === "object" && "version" in raw && raw.version === 1) {
    const saved = raw as Record<string, unknown>;
    return {
      type: asText(saved.projectType),
      offer: asText(saved.offer),
      businessName: asText(saved.businessName),
      reelFocus: asText(saved.reelFocus),
      reelCta: asText(saved.reelCta),
      promotionSource: asText(saved.promotionSource),
      direction: asText(saved.direction),
      format: asText(saved.format),
      extras: asList(saved.extras),
      tier: asText(saved.tier),
      range: asText(saved.range),
      coverage: asText(saved.coverage),
      quote: asText(saved.quote),
      timing: asText(saved.timing),
      request: asText(saved.request),
      additionalRequest: asText(saved.additionalRequest),
      deliverables: asList(saved.deliverables),
      notes: lead.details || "",
      budget: "",
    };
  }
  const sections = (lead.budget || "").split(" | ");
  const estimate = sections.find((s) => s.startsWith("Planning estimate: "));
  const pieces =
    estimate?.slice("Planning estimate: ".length).split(" · ") || [];
  const wedding = pieces[0] === "Wedding";
  if (wedding) pieces.shift();
  const structured = pieces.length >= 4;
  const format = sections.find((s) => s.startsWith("Format: "));
  const notes = lead.details || "";
  const direction =
    /^Creative direction: (Cinematic|High energy|Candid)\.(?:\n\n|$)/.exec(
      notes,
    );
  return {
    type: wedding ? "Wedding" : "",
    offer: "",
    businessName: "",
    reelFocus: "",
    reelCta: "",
    promotionSource: "",
    direction: direction?.[1] || "",
    format: format?.slice("Format: ".length) || "",
    extras: sections.filter(
      (s) => s && s !== format && s !== estimate && Boolean(estimate || format),
    ),
    tier: structured ? pieces[0] : "",
    range: structured ? pieces[1] : "",
    coverage: structured ? pieces[2] : "",
    quote: "",
    timing: "",
    request: "",
    additionalRequest: "",
    deliverables: structured ? pieces.slice(3) : [],
    notes: direction ? notes.slice(direction[0].length) : notes,
    budget:
      !estimate && !format
        ? lead.budget || ""
        : (!structured && estimate) || "",
  };
}
