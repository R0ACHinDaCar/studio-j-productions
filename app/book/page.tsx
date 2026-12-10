import { Inquiry } from "@/components/Inquiry";
import { services } from "@/lib/studio";
import "./brief.css";

export const metadata = {
  title: "Start a project",
  description:
    "Shape a creative brief for your next shoot with Studio J Productions.",
};

export default async function Book({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const service = (await searchParams).service;
  return (
    <main id="main" className="brief-page wrap">
      <Inquiry
        initialService={services.find((s) => s.name === service)?.name ?? ""}
      />
    </main>
  );
}
