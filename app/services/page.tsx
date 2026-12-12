import Link from "@/components/RouteMotion";
import { ContactBand } from "@/components/Portfolio";
import { services } from "@/lib/studio";
export const metadata = {
  title: "Film & photography services",
  description:
    "Explore wedding and event videography, promotional reels, photography, and sports coverage. Choose the kind of shoot you want to plan with Jake.",
  alternates: { canonical: "/services" },
};
export default function Services() {
  return (
    <main id="main">
      <div className="wrap">
        <header className="page-intro">
          <p className="label">Production services</p>
          <h1>
            What we <em>make.</em>
          </h1>
          <p className="lead">
            Film and photography for live events, brands, people, and athletes.
          </p>
        </header>
        <div className="detailed-services">
          {services.map((s) => (
            <section key={s.id} id={s.id} className="service-detail">
              <img
                src={"/media/" + s.image}
                loading="lazy"
                alt=""
                width="360"
                height="220"
              />
              <div>
                <h2>{s.name}</h2>
                <p>{s.details}</p>
              </div>
              <Link
                className="text-link"
                href={"/book?service=" + encodeURIComponent(s.name)}
              >
                Inquire<span className="sr-only"> about {s.name}</span>
              </Link>
            </section>
          ))}
        </div>
      </div>
      <ContactBand />
    </main>
  );
}
