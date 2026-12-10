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
    caption: "At the controls",
    src: "/media/strip-driver.webp",
    alt: "Hands adjusting the controls of a radio transmitter at the robot workshop",
    project: "Battle Bots",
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
    caption: "Under the scoreboard",
    src: "/media/strip-score.webp",
    alt: "The overhead scoreboard and lights above the Georgia robotics field",
    project: "FRC Georgia State Recap",
  },
];
