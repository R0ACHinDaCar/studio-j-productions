import { Portfolio, ContactBand } from "@/components/Portfolio";
export const metadata = { title: "Selected work" };
export default function Work() {
  return (
    <main id="main">
      <div className="wrap">
        <header className="page-intro">
          <p className="label">Portfolio</p>
          <h1>
            Selected <em>work.</em>
          </h1>
          <p className="lead">
            Three films from the studio. Open a project for an excerpt and the
            full film.
          </p>
        </header>
        <div className="page-bottom">
          <Portfolio expanded />
        </div>
      </div>
      <ContactBand />
    </main>
  );
}
