import type { MetadataRoute } from "next";
import { origin } from "@/lib/studio";
import { holidayReelOpen } from "@/lib/holiday-reel";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/work", "/services", "/about", "/book"];
  if (holidayReelOpen()) paths.push("/holiday-reel");
  return paths.map((path) => ({ url: origin + path }));
}
