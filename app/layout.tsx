import type { Metadata } from "next";
import { Header, Footer } from "@/components/Chrome";
import { origin } from "@/lib/studio";
import "./globals.css";
import "./motion.css";
import "@/components/proof.css";
import { RouteMotion } from "@/components/RouteMotion";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: {
    default: "Studio J Productions | Film & photography in Atlanta",
    template: "%s | Studio J Productions",
  },
  description:
    "Independent films and photography by Jake Smith in Atlanta, Georgia. Brand films, live events, sports coverage, and portraits.",
  openGraph: {
    type: "website",
    siteName: "Studio J Productions",
    images: [
      {
        url: "/media/reel-cover.webp",
        width: 1920,
        height: 1080,
        alt: "A frame from the Studio J reel",
      },
    ],
  },
  twitter: { card: "summary_large_image", images: ["/media/reel-cover.webp"] },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <RouteMotion />
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
