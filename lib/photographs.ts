export type ProjectPhoto = { file: string; alt: string };
export type PhotoProject = {
  title: string;
  category: string;
  description: string;
  images: readonly [ProjectPhoto, ...ProjectPhoto[]];
};

export const photoProjects: readonly PhotoProject[] = [
  {
    title: "The Well",
    category: "Food & drink",
    description:
      "From a watermelon drink on a white set to a burger served with golden wedges.",
    images: [
      {
        file: "the-well-drink.webp",
        alt: "Pink watermelon drink garnished with a lime wedge against white",
      },
      {
        file: "the-well-burger.webp",
        alt: "A cheeseburger served with golden potato wedges on a tray",
      },
      {
        file: "the-well-fries.webp",
        alt: "A serving of loaded fries photographed at the table",
      },
    ],
  },
  {
    title: "Night to Shine 2024",
    category: "Event photography",
    description:
      "A crown, a dance, and a roomful of guests celebrating together.",
    images: [
      {
        file: "night-to-shine-crown.webp",
        alt: "A guest in a suit receiving a crown on the dance floor",
      },
      {
        file: "night-to-shine-dance.webp",
        alt: "Two guests in formal wear dancing together",
      },
      {
        file: "night-to-shine-celebration.webp",
        alt: "Guests cheering under colored lights",
      },
    ],
  },
  {
    title: "Homestead",
    category: "Food photography",
    description:
      "The finishing pour over a steak, caught just before the dish leaves the kitchen.",
    images: [
      {
        file: "homestead-plated.webp",
        alt: "Sauce being poured over a plated steak",
      },
    ],
  },
];
