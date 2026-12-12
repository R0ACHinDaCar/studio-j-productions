export const aerialOptions = {
  none: { label: "No aerial coverage", price: 0 },
  standard: { label: "Standard aerial coverage", price: 100 },
  extended: { label: "Extended aerial coverage", price: 200 },
} as const;
export type AerialLevel = keyof typeof aerialOptions;

export function readAerial(value: unknown): AerialLevel | null {
  if (value === undefined) return "none";
  return typeof value === "string" && Object.hasOwn(aerialOptions, value)
    ? (value as AerialLevel)
    : null;
}

export function aerialLabel(level: AerialLevel) {
  const choice = aerialOptions[level];
  return choice.price
    ? choice.label + " (+$" + choice.price + ")"
    : choice.label;
}

// Bump when changing quoted prices or what a package includes.
export const pricingVersion = 2;
export const coverageChoices = [1, 2, 4, 8] as const;
export const packageNames = ["Essential", "Signature", "Extended"] as const;

const weddingDayFilm = "A short film of our wedding day";
const fullCeremony = "Our full ceremony from start to finish";
const photoGallery = "An edited photo gallery";
const campaignPhotos = "Photos for a campaign";
const stories = {
  event: { hours: 2, deliveries: ["Event highlights", "A performance film"] },
  wedding: { hours: 8, deliveries: [weddingDayFilm, fullCeremony] },
  brand: { hours: 1, deliveries: ["An Instagram reel", "A brand film"] },
  photography: { hours: 1, deliveries: [photoGallery, campaignPhotos] },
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

const weddingHours = [4, 8, 12] as const;

export function planningOptions(service: string, wedding: boolean) {
  const story = estimateStory(service, wedding);
  return story
    ? {
        ...stories[story],
        coverageChoices: wedding ? weddingHours : coverageChoices,
      }
    : null;
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function hourLabel(hours: number) {
  return hours + (hours === 1 ? " hour" : " hours");
}

export function projectEstimate(service: string, value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const wedding = input.wedding;
  if (typeof wedding !== "boolean" || (wedding && service !== "Events"))
    return null;
  const options = planningOptions(service, wedding);
  if (!options) return null;

  const delivery = options.deliveries.find(
    (choice) => choice === input.delivery,
  );
  const hours = options.coverageChoices.find(
    (choice) => choice === input.hours,
  );
  const tier = packageNames.find((choice) => choice === input.tier);
  const aerial = readAerial(input.aerial);
  if (!hours || !delivery || !tier || !aerial) return null;

  const extended = tier === "Extended";
  const upgraded = tier !== "Essential";
  const index = packageNames.indexOf(tier);
  const photo = service === "Photography";
  const rehearsal = wedding && extended ? 4 : 0;
  const coverage = hours + (extended && !wedding ? 2 : 0) + rehearsal;
  const storagePossible = !photo && (wedding ? hours : coverage) >= 8;
  const coverageLabel = wedding
    ? hourLabel(hours) +
      " on the wedding day" +
      (rehearsal ? " + 4 hours at the rehearsal dinner" : "")
    : hourLabel(coverage) + " on site";
  const deliverables: string[] = [delivery];
  let low: number;
  let high: number;
  const filmingRate = 50;
  const baseEdit = 100;

  if (wedding) {
    // Wedding production includes a larger edit and shoot preparation.
    const weddingDay = Math.max(1000, hours * filmingRate + baseEdit + 550);
    low = weddingDay + rehearsal * filmingRate + (upgraded ? 50 : 0);
    high = low + 100;
    if (upgraded)
      deliverables.push(
        delivery === fullCeremony
          ? "A short film of the wedding day"
          : "A separate cut for sharing",
      );
    if (extended)
      deliverables.push("Rehearsal dinner moments in the short film");
  } else if (photo) {
    const editing = baseEdit + [0, 40, 85][index];
    low = coverage * 35 + editing;
    high = coverage * 55 + editing;
    if (upgraded) deliverables.push("20 extra edited photos");
    if (extended) deliverables.push("A multi-location photo shoot");
  } else {
    const editing =
      baseEdit + [0, 50, 100][index] + (delivery === "A brand film" ? 50 : 0);
    low = coverage * filmingRate + editing;
    high = low + 50 + (storagePossible ? 100 : 0);
    if (upgraded)
      deliverables.push(
        delivery === "An Instagram reel"
          ? "A second cut with a different opening"
          : "A short social cut",
      );
    if (extended) deliverables.push("A third cut for another format");
  }
  if (aerial !== "none") {
    low += aerialOptions[aerial].price;
    high += aerialOptions[aerial].price;
    deliverables.push(aerialLabel(aerial));
  }
  return {
    aerial,
    tier,
    wedding,
    coverage,
    coverageLabel,
    storagePossible,
    low,
    high,
    range: dollars.format(low) + "–" + dollars.format(high),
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
    estimate.coverageLabel,
    ...estimate.deliverables,
  ].join(" · ");
}
