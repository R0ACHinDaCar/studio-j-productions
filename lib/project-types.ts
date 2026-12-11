const projectTypes: Record<string, readonly string[]> = {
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
