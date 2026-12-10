export type FilmstripFrame = {
  src: string;
  alt: string;
  project: string;
  caption: string;
};

export const filmstripFrames: readonly FilmstripFrame[] = [
  {
    caption: "Before the snap",
    src: "/media/strip-pitch.webp",
    alt: "A quarterback in blue calling for the snap under an open sky",
    project: "Studio reel",
  },
  {
    caption: "Down the aisle",
    src: "/media/strip-wedding.webp",
    alt: "An outdoor wedding ceremony in the warm light of sunset",
    project: "Eli & Maddie",
  },
  {
    caption: "Market from above",
    src: "/media/strip-market.webp",
    alt: "An aerial view of white vendor tents curving around a lawn",
    project: "Studio reel",
  },
  {
    caption: "In the stands",
    src: "/media/strip-stands.webp",
    alt: "Spectators in teal cheering from the competition stands",
    project: "FRC Georgia State Recap",
  },
  {
    caption: "Into the arena",
    src: "/media/strip-arena.webp",
    alt: "Two small combat robots facing each other across a wooden arena",
    project: "Battle Bots",
  },
  {
    caption: "Before the start",
    src: "/media/strip-cross-country.webp",
    alt: "An overhead view of the cross-country team in red warming up",
    project: "FCHS Cross Country",
  },
];
