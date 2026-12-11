import path from "node:path";
import { fileURLToPath } from "node:url";

export default {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async rewrites() {
    return [
      ["/logo-white.png", "/media/studio-j-mark-light.png"],
      ["/logo-black.png", "/media/studio-j-mark.png"],
      ["/og-image.jpg", "/media/reel-cover.webp"],
      ["/hero.mp4", "/media/studio-reel.mp4"],
      ["/hero-web.mp4", "/media/studio-reel.mp4"],
      ["/hero-poster.webp", "/media/reel-cover.webp"],
      ["/about/jake.jpg", "/media/jake-smith.webp"],
      ...["battle-bots", "frc-georgia", "commercial-air"].flatMap(
        (id, index) => [
          [
            "/projects/placeholder-" + (index + 1) + ".JPG",
            "/media/" + id + ".webp",
          ],
          [
            "/projects/placeholder-" + (index + 1) + ".mp4",
            "/media/" + id + ".mp4",
          ],
        ],
      ),
    ].map(([source, destination]) => ({ source, destination }));
  },
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      ...[
        "/p/:path*",
        "/join",
        "/auth/:path*",
        "/portal/:path*",
        "/admin/:path*",
      ].map((source) => ({
        source,
        headers: [
          {
            key: "Referrer-Policy",
            value: source === "/p/:path*" ? "same-origin" : "no-referrer",
          },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      })),
    ];
  },
};
