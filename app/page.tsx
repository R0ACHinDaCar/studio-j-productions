import Link from "@/components/RouteMotion";
import { Portfolio, ContactBand } from "@/components/Portfolio";
import { Reel } from "@/components/Reel";
import "./cinema.css";
import "./studio-portrait.css";
import { LegacyLanding } from "@/components/LegacyLanding";
import { services } from "@/lib/studio";

export default function Home() {
  return (
    <main id="main">
      <LegacyLanding />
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
      <section className="wrap section-space" id="selected-work">
        <div className="section-head">
          <h2>
            Selected work<span className="end-dot">.</span>
          </h2>
          <Link className="text-link" href="/work">
            All work
          </Link>
        </div>
        <Portfolio />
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
              <Link key={s.id} href={"/services#" + s.id}>
                <div>
                  <h3 id={"service-link-" + s.id}>{s.name}</h3>
                  <p>{s.description}</p>
                </div>
                <span className="line-plus" aria-hidden="true">
                  +
                </span>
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
