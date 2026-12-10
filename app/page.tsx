import Link from "next/link";
import { Portfolio, ContactBand } from "@/components/Portfolio";
import { Reel } from "@/components/Film";
import { LegacyLanding } from "@/components/LegacyLanding";
import { services } from "@/lib/studio";

export default function Home() {
  return (
    <main id="main">
      <LegacyLanding />
      <section className="home-intro wrap">
        <div>
          <p className="label studio-label">
            Atlanta, Georgia <span aria-hidden="true" /> Film & photography
          </p>
          <h1>
            Stories in <em>motion.</em>
          </h1>
        </div>
        <p className="hero-deck">
          Independent films and photography by Jake Smith. From the sidelines to
          the studio.
        </p>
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
                  <h3>{s.name}</h3>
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
          <img
            src="/media/jake-smith.webp"
            width="960"
            height="1440"
            alt="Jake Smith, founder and director of Studio J Productions"
            loading="lazy"
          />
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
