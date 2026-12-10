import type { MetadataRoute } from "next";
import { origin } from "@/lib/studio";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/work", "/services", "/about", "/book"].map((path) => ({
    url: origin + path,
  }));
}
