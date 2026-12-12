import { ContactBand } from "@/components/Portfolio";
export const metadata = {
  title: "About Jake Smith",
  description:
    "Meet Jake Smith, the filmmaker and photographer behind Studio J Productions. Learn how he got started and what he carries on a shoot.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Jake Smith · Studio J Productions",
    images: [
      {
        url: "/media/sunrise-field.webp",
        width: 1680,
        height: 945,
        alt: "The playing field at sunrise, from the Studio J reel",
      },
    ],
  },
};
export default function About() {
  return (
    <main id="main">
      <div className="wrap about-page">
        <header className="page-intro">
          <p className="label">About the studio</p>
          <h1>
            Behind the <em>lens.</em>
          </h1>
        </header>
        <section className="about-grid">
          <figure>
            <img
              src="/media/jake-smith.webp"
              width="960"
              height="1440"
              alt="Jake Smith smiling by the ocean"
            />
            <figcaption>
              Jake Smith <span>Founder & Director</span>
            </figcaption>
          </figure>
          <div className="about-copy">
            <h2>Hi, I’m Jake.</h2>
            <p className="lead">
              I started making films at 17. I loved how a cut, a sound, or a
              change in light could make you see a familiar moment differently.
            </p>
            <p>
              The summer before college, a university department hired me to
              tell its story. A few months later, I walked onto that same campus
              as a freshman.
            </p>
            <p>
              I run Studio J Productions in Atlanta and also take on shoots in
              Cumming, across Forsyth County, and in Macon. I shoot brand films,
              live events, sports, and stills. I’m the person you plan the shoot
              with and the one who puts the final edit in your hands.
            </p>
            <details className="kit">
              <summary>What’s in my camera bag?</summary>
              <p>
                Sony FX30 cinema camera, Sony A7 III, DJI RS3 and RS3 Mini
                gimbals, DJI Mini 3 Pro drone, GoPro Hero 12, wireless
                microphones, studio lighting, and much more.
              </p>
            </details>
          </div>
        </section>
      </div>
      <ContactBand />
    </main>
  );
}
