export const coverageChoices = [1, 2, 4, 8] as const;
export const packageNames = ["Essential", "Signature", "Extended"] as const;

const stories = {
  event: { hours: 2, deliveries: ["Event highlights", "A performance film"] },
  wedding: { hours: 4, deliveries: ["Wedding highlights", "A ceremony film"] },
  brand: { hours: 1, deliveries: ["An Instagram reel", "A brand film"] },
  photography: { hours: 1, deliveries: ["Portraits", "An event gallery"] },
  sports: { hours: 2, deliveries: ["Athlete highlights", "A team recap"] },
} as const;

function estimateStory(service: string, wedding: boolean) {
  switch (service) {
    case "Events":
      return wedding ? "wedding" : "event";
    case "Promotional Content":
      return "brand";
    case "Photography":
      return "photography";
    case "Sports":
      return "sports";
    default:
      return null;
  }
}

export function planningOptions(service: string, wedding: boolean) {
  const story = estimateStory(service, wedding);
  return story ? stories[story] : null;
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function projectEstimate(service: string, value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const wedding = input.wedding;
  if (typeof wedding !== "boolean" || (wedding && service !== "Events"))
    return null;
  const story = estimateStory(service, wedding);
  if (!story) return null;
  const hours = coverageChoices.find((choice) => choice === input.hours);
  const delivery = stories[story].deliveries.find(
    (choice) => choice === input.delivery,
  );
  const tier = packageNames.find((choice) => choice === input.tier);
  if (!hours || !delivery || !tier) return null;
  const index = packageNames.indexOf(tier);
  const coverage = hours + (index === 2 ? 2 : 0);
  const photo = story === "photography";
  const edits = wedding
    ? [175, 225, 250]
    : delivery === "A brand film"
      ? [150, 175, 200]
      : [100, 150, 200];
  const editing = edits[index];
  const shortPromo =
    delivery === "An Instagram reel" && coverage === 1 && index === 0;
  const low = shortPromo ? 150 : coverage * 40 + editing;
  const high = shortPromo
    ? 200
    : coverage * 60 + editing + (coverage >= 8 ? 100 : 0);
  const range = dollars.format(low) + "–" + dollars.format(high);
  const additional = photo
    ? "Five extra retouched selects"
    : delivery === "An Instagram reel"
      ? "A second cut with a different opening"
      : "A short social cut";
  const deliverables: string[] = [delivery];
  if (index > 0) deliverables.push(additional);
  if (index === 2)
    deliverables.push(
      photo
        ? "Separate sets for print and sharing"
        : "A third cut for another format",
    );
  return {
    tier,
    wedding,
    coverage,
    range,
    low,
    high,
    deliverables,
  };
}

export function estimateSummary(
  estimate: NonNullable<ReturnType<typeof projectEstimate>>,
) {
  return [
    (estimate.wedding ? "Wedding · " : "") +
      estimate.tier +
      " · " +
      estimate.range,
    estimate.coverage +
      (estimate.coverage === 1 ? " hour" : " hours") +
      " of coverage",
    ...estimate.deliverables,
  ].join(" · ");
}
