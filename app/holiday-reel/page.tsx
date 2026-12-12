import type { Metadata } from "next";
import { cache } from "react";
import Link from "@/components/RouteMotion";
import { HolidayReelForm } from "@/components/HolidayReelForm";
import { holidayReel, holidayReelOpen, reelSource } from "@/lib/holiday-reel";
import { todayInStudio } from "@/lib/project-dates";
import "./holiday.css";

export const dynamic = "force-dynamic";
const campaignDay = cache(() => todayInStudio());

function inactiveOffer(today: string) {
  if (today < holidayReel.start)
    return {
      title: "Winter reel requests open December 12.",
      description:
        "Return December 12 for the winter reel, or start planning a business video with Jake today.",
    };
  return {
    title: "The winter reel offer has ended.",
    description:
      "You can still plan a business video with Jake. Tell him what you’d like to film in the regular project builder.",
  };
}

export function generateMetadata(): Metadata {
  const today = campaignDay();
  const open = holidayReelOpen(today);
  const { title, description } = open
    ? {
        title: "The $125 Winter Reel",
        description:
          "Request a $125 vertical Instagram reel for your local business. See the current filming areas, dates and package details.",
      }
    : inactiveOffer(today);
  const image = open ? "/media/the-well-burger.webp" : "/media/reel-cover.webp";
  const listingTitle = title.replace(/\.$/, "");
  const shareTitle = listingTitle + " · Studio J Productions";
  return {
    title: listingTitle,
    description,
    alternates: { canonical: "/holiday-reel" },
    robots: { index: open, follow: true },
    openGraph: { title: shareTitle, description, images: [image] },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [image],
    },
  };
}

export default async function HolidayPage({
  searchParams,
}: {
  searchParams: Promise<{
    utm_source?: string | string[];
    source?: string | string[];
  }>;
}) {
  const today = campaignDay();
  if (!holidayReelOpen(today)) {
    const { title, description } = inactiveOffer(today);
    return (
      <main id="main" className="wrap holiday-inactive">
        <section className="holiday-receipt" aria-labelledby="holiday-title">
          <p className="label">Studio J Productions · Winter Reel</p>
          <h1 id="holiday-title">{title}</h1>
          <p>{description}</p>
          <Link
            href="/book?service=Promotional%20Content"
            className="button ink"
          >
            Build a project
          </Link>
        </section>
      </main>
    );
  }
  const query = await searchParams;
  const source = reelSource(query.utm_source) || reelSource(query.source);
  return (
    <main id="main" className="wrap holiday-page">
      <section className="holiday-story" aria-labelledby="holiday-title">
        <p className="label">Studio J Productions · Winter Reel</p>
        <h1 id="holiday-title">
          Your business,
          <br />
          <em>in a reel.</em>
        </h1>
        <p className="lead">
          Give people a reason to stop by. I’ll film your space, your team, or a
          favorite product and turn it into a short Instagram reel.
        </p>
        <div className="holiday-price">
          <strong>{holidayReel.price}</strong>
          <span>One winter business reel</span>
        </div>
        <p>
          {holidayReel.coverage}. You’ll receive one edited 15–30 second
          vertical Instagram reel with one round of revisions. Aerial coverage
          is available separately through the project builder.
        </p>
        <dl className="reel-markets">
          {holidayReel.markets
            .filter((market) => today <= market.end)
            .map((market) => (
              <div key={market.name}>
                <dt>{market.name.replace(", GA", "")}</dt>
                <dd>{market.dates}</dd>
              </div>
            ))}
        </dl>
        <p className="holiday-window">
          Request your shoot online by January 31, 2027. You can request a
          January date in advance.
        </p>
        <figure>
          <img
            src="/media/the-well-burger.webp"
            alt="A burger and golden wedges photographed for The Well"
            width={1067}
            height={1600}
          />
          <figcaption>The Well · Food photography by Studio J</figcaption>
        </figure>
      </section>
      <section
        className="holiday-request"
        id="build-reel"
        tabIndex={-1}
        aria-label="Build a winter reel"
      >
        <HolidayReelForm today={today} source={source} />
      </section>
    </main>
  );
}
