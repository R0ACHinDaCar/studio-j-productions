import Link from "@/components/RouteMotion";
import { ContactBand } from "@/components/Portfolio";
import { Film } from "@/components/Film";
import { Icon } from "@/components/Icon";
import { Reel } from "@/components/Reel";
import "./cinema.css";
import "./studio-portrait.css";
import "./featured-wedding.css";
import { LegacyLanding } from "@/components/LegacyLanding";
import { services } from "@/lib/studio";
import { holidayReel, holidayReelOpen } from "@/lib/holiday-reel";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { absolute: "Studio J Productions | Georgia videography & photography" },
  description:
    "Watch the studio reel and Eli and Maddie’s vintage wedding film. Jake Smith films and photographs projects in Atlanta, Cumming, Forsyth County, and Macon.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <main id="main">
      <LegacyLanding />
      {holidayReelOpen() && (
        <aside className="winter-home-band" aria-label="Winter offer">
          <Link href="/holiday-reel?utm_source=website">
            <span>Winter reels for local businesses · <strong>{holidayReel.price}</strong></span>
            <span className="winter-home-action">
              View offer <Icon name="arrow-right" size={14} />
            </span>
          </Link>
        </aside>
      )}
      <section className="opening-titles wrap" aria-labelledby="opening-title">
        <div className="opening-credit">
          <p>Film &amp; photography</p>
          <span className="credit-rule" aria-hidden="true" />
          <p>Atlanta, Georgia</p>
        </div>
        <h1 id="opening-title">
          <span>Stories in</span> <em>motion.</em>
        </h1>
      </section>
      <Reel />
      <section
        className="wrap section-space wedding-feature"
        id="selected-work"
        aria-labelledby="featured-wedding-title"
      >
        <Film
          title="Eli & Maddie Smith"
          source="/media/smith-wedding-film.mp4"
          poster="/media/smith-wedding-feature.webp"
          className="film-launch wedding-film"
          label="Watch Eli and Maddie Smith’s wedding film"
          initialAspect={16 / 9}
          mediaLabel="Wedding film"
          mediaDetail="26 seconds"
          hoverPreview
        >
          <span className="film-image">
            <img
              src="/media/smith-wedding-feature.webp"
              width="1560"
              height="878"
              alt="Eli and Maddie kissing in the field as the sun sets behind them"
              loading="lazy"
            />
          </span>
          <span className="wedding-watch">
            <Icon name="play" size={14} />
            Watch the film
          </span>
        </Film>
        <div className="wedding-story">
          <p className="label">Featured wedding film</p>
          <h2 id="featured-wedding-title">
            Eli &amp; <em>Maddie</em> Smith<span className="end-dot">.</span>
          </h2>
          <p>
            Eli and Maddie wanted their wedding film to feel vintage. The venue
            gave me beautiful light to work with, from the ceremony to the
            bubbles that followed them out to the car.
          </p>
          <p>
            I built a rig around a rented lens for a softer background, added a
            gold diffusion filter, and used a matte box to control the light. I
            finished the vintage look in the edit.
          </p>
          <div className="wedding-links">
            <Link
              className="text-link"
              href="/book?service=Events&occasion=wedding"
            >
              Plan a wedding film
            </Link>
            <Link className="text-link" href="/work">
              Explore all work
            </Link>
          </div>
        </div>
      </section>
      <section className="service-strip">
        <div className="wrap service-split">
          <div>
            <p className="label">Services</p>
            <h2>
              Behind <br />
              the camera<span className="end-dot">.</span>
            </h2>
          </div>
          <div className="service-lines">
            {services.map((s) => (
              <Link
                key={s.id}
                href={"/services#" + s.id}
                aria-labelledby={"service-link-" + s.id}
                aria-describedby={"service-summary-" + s.id}
              >
                <div>
                  <h3 id={"service-link-" + s.id}>{s.name}</h3>
                  <p id={"service-summary-" + s.id}>{s.description}</p>
                </div>
                <Icon name="arrow-right" size={22} />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap studio-story section-space">
        <div className="portrait-home">
          <span className="portrait-focus">
            <img
              src="/media/studio-trackside.webp"
              width="2304"
              height="1536"
              alt="Jake Smith with his camera beside the robotics competition floor"
              loading="lazy"
              decoding="async"
            />
          </span>
        </div>
        <div>
          <p className="label">The studio</p>
          <h2>
            Meet <em>Jake.</em>
          </h2>
          <p className="lead">
            When you work with Studio J, you work directly with me, from the
            first conversation to the final frame.
          </p>
          <Link className="text-link" href="/about">
            About the studio
          </Link>
        </div>
      </section>
      <ContactBand />
    </main>
  );
}
