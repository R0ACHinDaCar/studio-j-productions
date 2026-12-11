export const studioEmail = "sjake7082@gmail.com";
export function deskProjectId(value: unknown): string | undefined {
  return typeof value === "string" &&
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)
    ? value.toLowerCase()
    : undefined;
}
export function studioArrivalUrl() {
  return "/portal?arrival=" + crypto.randomUUID();
}
export const origin = "https://www.studiojproductions.net";
export const statuses = [
  "Inquiry",
  "Filming",
  "Editing",
  "Review",
  "Delivered",
  "Delivered / Paid",
] as const;

export type StudioFilm = {
  id: string;
  title: string;
  category: string;
  alt: string;
  workCover: string;
  workAlt: string;
  initialAspect?: number;
  description: string;
  full?: string;
};

export const films: readonly StudioFilm[] = [
  {
    id: "eli-maddie",
    title: "Eli & Maddie",
    category: "Wedding film",
    alt: "Eli and Maddie holding hands in a field at sunset",
    workCover: "work-eli-maddie.webp",
    workAlt: "The couple standing together beneath the bridal veil",
    description:
      "An outdoor ceremony and a quiet moment together in the last light of the day.",
  },
  {
    id: "fchs-cross-country",
    title: "FCHS Cross Country",
    category: "Sports film",
    alt: "A runner in a red singlet following the wooded race course",
    workCover: "work-fchs-cross-country.webp",
    workAlt: "A field of cross-country runners leaving the starting line",
    description:
      "Race day with FCHS, from the team warm-up to the course through the woods.",
    full: "https://drive.google.com/file/d/1h0LMV0jmm8wI7C46tqb-2QfZodYK2i5n/view",
  },
  {
    id: "battle-bots",
    initialAspect: 480 / 854,
    title: "Battle Bots",
    category: "Brand film",
    alt: "The orange cutting disc and motor of a combat robot",
    workCover: "work-controls.webp",
    workAlt: "Hands connecting the wiring of a robot in the workshop",
    description:
      "A close look at the moving parts of a combat robot, cut for a promotional film.",
    full: "https://ug.link/endeavor/filemgr/share-download/?id=e9fcd40de8f24a93b57cba82b49cd565",
  },
  {
    id: "frc-georgia",
    initialAspect: 480 / 854,
    title: "FRC Georgia State Recap",
    category: "Event film",
    alt: "A robot collecting yellow game pieces at the FRC Georgia competition",
    workCover: "work-pit.webp",
    workAlt: "Team members leaning over their robot at the Georgia competition",
    description:
      "A recap of the Georgia state robotics competition, from the field to the teams behind the machines.",
    full: "https://ug.link/endeavor/filemgr/share-download/?id=99fa82b9fc0340b6abbba59db670beb9",
  },
  {
    id: "commercial-air",
    title: "Commercial Air Systems",
    category: "Brand film",
    alt: "A Commercial Air Systems crew guiding a crane-lifted HVAC unit",
    workCover: "work-rooftop.webp",
    workAlt: "Rooftops seen from above the Commercial Air Systems job site",
    description:
      "A field crew guides an HVAC unit into place in this on-location film for Commercial Air Systems.",
    full: "https://ug.link/endeavor/filemgr/share-download/?id=06683b38119b48238d4cf956b0c6a41e",
  },
] as const;

export const services = [
  {
    id: "events",
    name: "Events",
    description: "The room, the crowd, and the moments between them.",
    details:
      "Wedding videos from the ceremony through the send-off, plus coverage for conferences, private celebrations, and live performances.",
    image: "night-to-shine-celebration.webp",
  },
  {
    id: "promotional-content",
    name: "Promotional Content",
    description: "Brand and product films with a clear point of view.",
    details:
      "Brand films, product showcases, launch campaigns, and social edits.",
    image: "service-brand.webp",
  },
  {
    id: "photography",
    name: "Photography",
    description: "Still images for the people and products behind a brand.",
    details:
      "Portraits, product photography, event stills, and commercial imagery.",
    image: "homestead-plated.webp",
  },
  {
    id: "sports",
    name: "Sports",
    description:
      "The anticipation before the play and the energy that follows.",
    details:
      "Game coverage, highlight reels, athlete profiles, and team films.",
    image: "service-sports.webp",
  },
] as const;
export const formats = ["Horizontal", "Vertical", "Not sure yet"];
export const upgrades = [
  "GoPro Coverage",
  "Expedited Editing",
  "Photos & Video",
  "Interviews",
  "Full Day of Filming",
];

export type Client = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
};
export const projectFields =
  "id,client_id,title,status,description,nas_link,photo_link,video_link,invoice_link,invoice_path,amount_due_cents,invoice_paid,paid_on,completion_date,collection_url,cover_path,thumbnail_url";
export type Project = {
  id: string;
  client_id: string;
  title: string;
  status: string;
  description: string | null;
  nas_link: string | null;
  photo_link: string | null;
  video_link: string | null;
  invoice_link: string | null;
  invoice_path: string | null;
  amount_due_cents: number | null;
  invoice_paid: boolean;
  paid_on: string | null;
  completion_date: string | null;
  collection_url: string | null;
  thumbnail_url: string | null;
  cover_path: string | null;
};
export type DeskProject = Project & { archived: boolean };
export type Note = {
  id: string;
  project_id: string;
  sender: string;
  content: string;
  created_at: string;
};
export type Lead = {
  archived_at?: string | null;
  brief?: unknown;
  id: string;
  name: string;
  email: string;
  phone: string | null;
  service: string;
  location: string;
  date: string | null;
  budget: string | null;
  details: string | null;
  created_at: string;
};
export type Result = { error?: string; ok?: boolean };

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatAmountDue(cents: number) {
  return usd.format(cents / 100);
}

export function projectCoverHref(project: Project) {
  if (!project.cover_path) return webLink(project.thumbnail_url);
  const version = project.cover_path.slice(
    project.cover_path.lastIndexOf("/") + 1,
  );
  return (
    "/portal/projects/" +
    encodeURIComponent(project.id) +
    "/cover?v=" +
    encodeURIComponent(version)
  );
}

export function projectInvoiceHref(project: Project) {
  return project.invoice_path
    ? "/portal/projects/" + encodeURIComponent(project.id) + "/invoice"
    : webLink(project.invoice_link);
}

export function webLink(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function nextStep(status: string, files: boolean) {
  switch (status) {
    case "Inquiry":
      return "Share your shoot details with Jake below.";
    case "Filming":
      return "Filming is underway. You can send Jake a note about the shoot.";
    case "Editing":
      return "Jake is working on your edit. Review links will appear here when ready.";
    case "Review":
      return files
        ? "Watch the cut, then leave your feedback below."
        : "Your project is in review. Jake will share the cut here.";
    case "Delivered":
    case "Delivered / Paid":
      return files
        ? "Your final files are ready to open."
        : "Your project is complete. Contact Jake below for delivery details.";
    default:
      return "Find project updates and contact Jake here.";
  }
}
