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
            Film and photography by Jake Smith, from the starting line to the
            wedding aisle.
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
