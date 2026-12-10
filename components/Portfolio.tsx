import Link from "next/link";
import { films } from "@/lib/studio";
import { Film } from "./Film";
import { Icon } from "./Icon";

export function Portfolio({ expanded = false }: { expanded?: boolean }) {
  return (
    <div className={expanded ? "portfolio-grid expanded" : "portfolio-grid"}>
      {films.map((film) => (
        <article className="film-card" key={film.id}>
          <Film
            title={film.title}
            source={"/media/" + film.id + ".mp4"}
            poster={"/media/" + film.id + ".webp"}
            full={film.full}
            className="film-launch"
            label={"Watch " + film.title}
          >
            <span className="film-image">
              <img
                src={"/media/" + (expanded ? film.workCover : film.id + ".webp")}
                alt={expanded ? film.workAlt : film.alt}
                loading="lazy"
                width="720"
                height="680"
              />
              <span className="card-play">
                <Icon name="play" size={16} />
              </span>
            </span>
            <span className="film-category">{film.category}</span>
            <span className="film-name">{film.title}</span>
          </Film>
          {expanded && <p>{film.description}</p>}
        </article>
      ))}
    </div>
  );
}
export function ContactBand() {
  return (
    <section className="contact-band">
      <div className="wrap contact-inner">
        <div>
          <p className="label">Work with Studio J</p>
          <h2>Have a shoot in mind?</h2>
        </div>
        <Link className="button ink" href="/book">
          Start a project
        </Link>
      </div>
    </section>
  );
}
