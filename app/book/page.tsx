import { Inquiry } from "@/components/Inquiry";
import { services, studioEmail } from "@/lib/studio";
export const metadata = { title: "Start a project" };
export default async function Book({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const service = (await searchParams).service;
  return (
    <main id="main" className="wrap booking">
      <header>
        <p className="label">Project inquiry</p>
        <h1>
          Let’s make <br />
          <em>something.</em>
        </h1>
        <p className="lead">
          Tell Jake what you have in mind. A date, a location, or an idea is a
          good place to start.
        </p>
        <a className="text-link" href={"mailto:" + studioEmail}>
          Email Jake directly
        </a>
      </header>
      <Inquiry
        initialService={services.find((s) => s.name === service)?.name ?? ""}
      />
    </main>
  );
}
