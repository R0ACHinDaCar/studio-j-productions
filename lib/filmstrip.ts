export type FilmstripFrame = {
  src: string;
  filmId?: string;
  alt: string;
  project: string;
  caption: string;
};

export const filmstripFrames: readonly FilmstripFrame[] = [
  {
    caption: "Down the aisle",
    src: "/media/strip-wedding.webp",
    alt: "An outdoor wedding ceremony in the warm light of sunset",
    project: "Eli & Maddie",
    filmId: "eli-maddie",
  },
  {
    caption: "On the competition floor",
    src: "/media/strip-robot-collector.webp",
    alt: "A competition robot collects bright yellow balls inside the arena",
    project: "FRC Georgia State Recap",
    filmId: "frc-georgia",
  },
  {
    caption: "Lunch at The Well",
    src: "/media/strip-well-lunch.webp",
    alt: "A burger in a golden bun and roasted potato wedges on a tray",
    project: "The Well",
  },
  {
    caption: "Side by side",
    src: "/media/strip-course-runners.webp",
    alt: "Two cross-country runners in red racing side by side along the wooded course",
    project: "FCHS Cross Country",
    filmId: "fchs-cross-country",
  },
  {
    caption: "Market from above",
    src: "/media/strip-market.webp",
    alt: "An aerial view of white vendor tents curving around a lawn",
    project: "Studio reel",
    filmId: "studio-reel",
  },
  {
    caption: "Sparks on contact",
    src: "/media/strip-contact-sparks.webp",
    alt: "Sparks fly where a purple combat robot hits its black opponent",
    project: "Battle Bots",
    filmId: "battle-bots",
  },
];
