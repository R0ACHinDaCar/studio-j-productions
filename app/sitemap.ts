import type { MetadataRoute } from "next";
import { origin } from "@/lib/studio";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/work", "/services", "/about", "/book", "/holiday-reel"].map(
    (path) => ({
      url: origin + path,
    }),
  );
}
