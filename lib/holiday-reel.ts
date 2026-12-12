import { todayInStudio, validDate } from "./project-dates";

export const holidayReel = {
  id: "winter-reel-2026-27",
  type: "Winter Instagram reel",
  price: "$125",
  start: "2026-12-12",
  end: "2027-01-31",
  markets: [
    {
      name: "Cumming / Forsyth County, GA",
      label: "Forsyth & within an hour of Cumming",
      start: "2026-12-12",
      end: "2026-12-31",
      dates: "Dec 12–31, 2026",
    },
    {
      name: "Macon / Bibb County, GA",
      label: "Macon / Bibb County",
      start: "2027-01-11",
      end: "2027-01-31",
      dates: "Jan 11–31, 2027",
    },
  ],
  focuses: ["A product", "A service", "Our team", "Help me choose"],
  coverage: "Up to 45 minutes at one local business location",
  deliverables: [
    "One edited 15–30 second vertical Instagram reel",
    "One round of revisions",
  ],
} as const;
export const reelSources = [
  "Flyer / QR code",
  "Instagram",
  "Email",
  "Studio J website",
  "Other",
] as const;
export function reelSource(value: unknown) {
  if (typeof value !== "string") return "";
  const text = value.trim().toLowerCase();
  if (["qr", "print", "flyer", "print-qr", "flyer / qr code"].includes(text))
    return reelSources[0];
  if (["ig", "instagram"].includes(text)) return reelSources[1];
  if (text === "email") return reelSources[2];
  if (["website", "studio j website"].includes(text)) return reelSources[3];
  return text === "other" ? reelSources[4] : "";
}
export function holidayReelOpen(day = todayInStudio()) {
  return day >= holidayReel.start && day <= holidayReel.end;
}
export function reelMarkets(day: string) {
  return holidayReel.markets.filter((market) => day <= market.end);
}
type ReelRequest = {
  business: string;
  location: string;
  date: string;
  focus: string;
  cta: string;
  source: string;
};
export function holidayRequest(
  body: Record<string, unknown>,
  day: string,
): ReelRequest | { error: string; status: number } {
  if (!holidayReelOpen(day))
    return {
      error:
        "This winter offer is closed. You can still request a regular promotional shoot.",
      status: 410,
    };
  const business =
    typeof body.businessName === "string" ? body.businessName.trim() : "";
  const address = typeof body.location === "string" ? body.location.trim() : "";
  const market = reelMarkets(day).find((item) => item.name === body.area);
  if (
    !business ||
    business.length > 150 ||
    address.length < 3 ||
    address.length > 200 ||
    !market ||
    body.localBusiness !== true
  )
    return {
      error:
        "Enter your business name, shoot address and an available local filming area.",
      status: 400,
    };
  const date = body.date ?? "";
  if (
    typeof date !== "string" ||
    (date &&
      (!validDate(date) ||
        date < day ||
        date < market.start ||
        date > market.end))
  )
    return {
      error:
        "Choose a shoot date in your area's filming window, or leave the date open for Jake.",
      status: 400,
    };
  const focus = holidayReel.focuses.find((item) => item === body.focus);
  const cta = body.cta ?? "";
  if (!focus || typeof cta !== "string" || cta.length > 220)
    return {
      error:
        "Choose a focus for your reel and keep your optional call to action under 220 characters.",
      status: 400,
    };
  if (
    body.estimate !== undefined ||
    body.customBrief !== undefined ||
    body.aerial !== undefined ||
    (body.upgrades !== undefined &&
      (!Array.isArray(body.upgrades) || body.upgrades.length > 0))
  )
    return {
      error:
        "The winter reel has a fixed scope. Use the project builder for other deliverables.",
      status: 400,
    };
  return {
    business,
    location: address + " · " + market.label,
    date,
    focus,
    cta: cta.trim(),
    source: reelSource(body.source) || "Direct / untagged",
  };
}
