import { deliveryUrl } from "@/supabase/functions/project-access/delivery-url";
export { deliveryUrl };

export function deliveryLinks(
  photos: string | null | undefined,
  video: string | null | undefined,
  files: string | null | undefined,
) {
  const photoUrl = deliveryUrl(photos);
  const videoUrl = deliveryUrl(video);
  const combinedUrl = deliveryUrl(files);
  const links: {
    label: string;
    icon: "photo" | "film" | "file";
    href: string;
  }[] = [];
  if (photoUrl)
    links.push({ label: "Open photos", icon: "photo", href: photoUrl });
  if (videoUrl)
    links.push({ label: "Open videos", icon: "film", href: videoUrl });
  if (combinedUrl && combinedUrl !== photoUrl && combinedUrl !== videoUrl)
    links.push({
      label: "Open project files",
      icon: "file",
      href: combinedUrl,
    });
  return links;
}
