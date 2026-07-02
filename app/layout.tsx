import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import AuthRedirect from "@/components/AuthRedirect";
import Footer from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  // ── Basic
  title: {
    default: "Studio J Productions",
    template: "%s | Studio J Productions",
  },
  description:
    "Premium cinematic films that empower businesses, brands, and people alike to leave an impression. Based in Atlanta, Georgia.",
  keywords: [
    "videographer Atlanta",
    "video production Atlanta",
    "cinematic films",
    "event videography",
    "promotional video",
    "sports videography",
    "photography Atlanta",
    "Studio J Productions",
  ],

  // ── Open Graph (Facebook, iMessage, LinkedIn previews)
  openGraph: {
    title: "Studio J Productions",
    description:
      "Premium cinematic films that empower businesses, brands, and people alike to leave an impression.",
    url: "https://www.studiojproductions.net",
    siteName: "Studio J Productions",
    images: [
      {
        url: "https://www.studiojproductions.net/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Studio J Productions — Cinematic Films",
      },
    ],
    locale: "en_US",
    type: "website",
  },

  // ── Twitter / X card
  twitter: {
    card: "summary_large_image",
    title: "Studio J Productions",
    description:
      "Premium cinematic films that empower businesses, brands, and people alike to leave an impression.",
    images: ["https://www.studiojproductions.net/og-image.jpg"],
  },

  // ── Favicon
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  // ── Canonical URL
  metadataBase: new URL("https://www.studiojproductions.net"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <AuthRedirect />
        {children}
        <Footer />
      </body>
    </html>
  );
}