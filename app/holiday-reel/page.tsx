import Link from "@/components/RouteMotion";
import { HolidayReelForm } from "@/components/HolidayReelForm";
import { holidayReel, holidayReelOpen, reelSource } from "@/lib/holiday-reel";
import { todayInStudio } from "@/lib/project-dates";
import "./holiday.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "The $125 Winter Reel",
  description:
    "Build a $125 vertical Instagram reel for your local business. Cumming and Forsyth County shoots in December, Macon and Bibb County shoots in January.",
  alternates: { canonical: "/holiday-reel" },
  openGraph: {
    title: "The $125 Winter Reel · Studio J Productions",
    images: ["/media/the-well-burger.webp"],
  },
};

export default async function HolidayPage({
  searchParams,
}: {
  searchParams: Promise<{
    utm_source?: string | string[];
    source?: string | string[];
  }>;
}) {
  const today = todayInStudio();
  const open = holidayReelOpen(today);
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
          One location, up to 30 minutes on site, and one edited 15–30 second
          vertical Instagram reel with one round of revisions. Aerial coverage
          is available separately through the project builder.
        </p>
        {open && (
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
        )}
        {open && (
          <p className="holiday-window">
            Request your shoot online by January 31, 2027. You can request a
            January date in advance.
          </p>
        )}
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
        id={open ? "build-reel" : undefined}
        tabIndex={open ? -1 : undefined}
        aria-label="Build a winter reel"
      >
        {open ? (
          <HolidayReelForm today={today} source={source} />
        ) : (
          <div className="holiday-receipt">
            <h2>
              {today < holidayReel.start
                ? "Requests open December 12."
                : "The winter offer has ended."}
            </h2>
            <p>
              You can plan another business reel with Jake through the project
              builder.
            </p>
            <Link
              href="/book?service=Promotional%20Content"
              className="button ink"
            >
              Build a project
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
