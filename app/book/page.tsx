import { Inquiry } from "@/components/Inquiry";
import Link from "@/components/RouteMotion";
import { holidayReelOpen } from "@/lib/holiday-reel";
import { inquirySubjects } from "@/lib/project-types";
import "./brief.css";

export const metadata = {
  title: "Start a project",
  description:
    "Shape a creative brief for your next shoot with Studio J Productions.",
};

export default async function Book({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; occasion?: string }>;
}) {
  const { service, occasion } = await searchParams;
  return (
    <main id="main" className="brief-page wrap">
      {holidayReelOpen() && (
        <Link
          className="winter-book-link"
          href="/holiday-reel?utm_source=website"
        >
          Local business? Build a $125 winter Instagram reel{" "}
          <span aria-hidden="true">↗</span>
        </Link>
      )}
      <Inquiry
        initialService={
          inquirySubjects.find((s) => s.name === service)?.name ?? ""
        }
        initialWedding={service === "Events" && occasion === "wedding"}
      />
    </main>
  );
}
