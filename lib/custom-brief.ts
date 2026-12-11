export const customService = "Other";
export const mediaChoices = [
  "Video",
  "Photography",
  "Photo + video",
  "Still exploring",
] as const;
export const undecidedOutput = "Help me choose";
export type CustomBrief = {
  outputs: string[];
  request: string;
  coverage: string;
  timing: string;
};
export const emptyCustomBrief: CustomBrief = {
  outputs: [],
  request: "",
  coverage: "",
  timing: "",
};
export function customOutputs(media: string) {
  const photos = "An edited photo gallery";
  if (media === "Photography")
    return [photos, "Portraits", "Product photos", undecidedOutput];
  if (media === "Video")
    return [
      "Short social clips",
      "A longer film",
      "A video series",
      undecidedOutput,
    ];
  return ["Short social clips", "A longer film", photos, undecidedOutput];
}
export function readCustomBrief(
  value: unknown,
  media: string,
): CustomBrief | null {
  if (
    !value ||
    typeof value !== "object" ||
    !mediaChoices.some((choice) => choice === media)
  )
    return null;
  const input = value as Record<string, unknown>;
  const allowed = customOutputs(media);
  if (
    !Array.isArray(input.outputs) ||
    input.outputs.length > allowed.length ||
    !input.outputs.every(
      (item) => typeof item === "string" && allowed.includes(item),
    )
  )
    return null;
  const outputs = [...new Set<string>(input.outputs)];
  if (outputs.includes(undecidedOutput) && outputs.length !== 1) return null;
  for (const [field, limit] of [
    ["request", 1200],
    ["coverage", 160],
    ["timing", 160],
  ] as const) {
    if (typeof input[field] !== "string" || input[field].length > limit)
      return null;
  }
  const request = (input.request as string).trim();
  if (!outputs.length && !request) return null;
  return {
    outputs,
    request,
    coverage: (input.coverage as string).trim(),
    timing: (input.timing as string).trim(),
  };
}
