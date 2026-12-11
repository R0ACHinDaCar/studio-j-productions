import Link from "@/components/RouteMotion";
import { films, type StudioFilm } from "@/lib/studio";
import { photoProjects, type PhotoProject } from "@/lib/photographs";
import { Film, PhotoGallery } from "./Film";
import { Icon } from "./Icon";

function Cover({
  file,
  alt,
  title,
  category,
  still,
}: {
  file: string;
  alt: string;
  title: string;
  category: string;
  still?: boolean;
}) {
  return (
    <>
      <span className="film-image">
        <img
          src={"/media/" + file}
          alt={alt}
          loading="lazy"
          width="720"
          height="680"
        />
        <span className="card-play">
          <Icon name={still ? "photo" : "play"} size={still ? 19 : 16} />
        </span>
      </span>
      <span className="film-category">{category}</span>
      <span className="film-name">{title}</span>
    </>
  );
}

function FilmCard({
  film,
  expanded = false,
}: {
  film: StudioFilm;
  expanded?: boolean;
}) {
  return (
    <article className="film-card">
      <Film
        title={film.title}
        source={"/media/" + film.id + ".mp4"}
        poster={"/media/" + film.id + ".webp"}
        full={film.full}
        mediaLabel="Project excerpt"
        hoverPreview={!expanded}
        initialAspect={film.initialAspect}
        className="film-launch"
        label={"Watch " + film.title}
      >
        <Cover
          file={expanded ? film.workCover : film.id + ".webp"}
          alt={expanded ? film.workAlt : film.alt}
          title={film.title}
          category={film.category}
        />
      </Film>
      {expanded && <p>{film.description}</p>}
    </article>
  );
}

function PhotoCard({
  project,
  expanded = false,
}: {
  project: PhotoProject;
  expanded?: boolean;
}) {
  const cover =
    expanded && project.images.length > 1
      ? project.images[1]
      : project.images[0];
  return (
    <article className="film-card">
      <PhotoGallery
        title={project.title}
        images={project.images}
        className="film-launch"
        label={"View " + project.title + " photography"}
      >
        <Cover
          file={cover.file}
          alt={cover.alt}
          title={project.title}
          category={project.category}
          still
        />
      </PhotoGallery>
      {expanded && <p>{project.description}</p>}
    </article>
  );
}

export function Portfolio({ expanded = false }: { expanded?: boolean }) {
  if (!expanded)
    return (
      <div className="portfolio-grid">
        <FilmCard film={films[0]} />
        <PhotoCard project={photoProjects[0]} />
        <FilmCard film={films[1]} />
      </div>
    );
  return (
    <>
      <section aria-labelledby="work-films">
        <h2 className="collection-title" id="work-films">
          Films
        </h2>
        <div className="portfolio-grid expanded">
          {films.map((film) => (
            <FilmCard key={film.id} film={film} expanded />
          ))}
        </div>
      </section>
      <section className="photo-projects" aria-labelledby="work-photography">
        <h2 className="collection-title" id="work-photography">
          Photography
        </h2>
        <div className="portfolio-grid expanded">
          {photoProjects.map((project) => (
            <PhotoCard key={project.title} project={project} expanded />
          ))}
        </div>
      </section>
    </>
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
