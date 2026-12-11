import { services } from "./studio";
import { customService, mediaChoices } from "./custom-brief";

// “Other” is a booking choice, not a new portfolio service.
export const inquirySubjects = [
  ...services.map(({ id, name }) => ({ id, name })),
  { id: "other", name: customService },
] as const;

const projectTypes: Record<string, readonly string[]> = {
  [customService]: mediaChoices,
  Events: ["Celebration", "Live performance", "Wedding"],
  "Promotional Content": [
    "Local business",
    "Product launch",
    "Social campaign",
  ],
  Photography: ["Portraits", "Products & spaces", "Event photography"],
  Sports: ["Game or tournament", "Athlete profile", "Team season"],
};

export function projectTypesFor(service: string): readonly string[] {
  return Object.hasOwn(projectTypes, service) ? projectTypes[service] : [];
}

export function defaultProjectType(service: string) {
  return service === customService
    ? "Still exploring"
    : projectTypesFor(service)[0] || "";
}
