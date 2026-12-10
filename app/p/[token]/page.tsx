import { sharedProject } from "@/lib/guest";
import { PasswordGate } from "@/components/PasswordGate";
import { Icon } from "@/components/Icon";
import { webLink } from "@/lib/studio";
import { lock } from "./actions";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private project",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
  openGraph: {
    title: "Private project · Studio J Productions",
    description: "Password required.",
    images: [],
  },
  twitter: {
    title: "Private project · Studio J Productions",
    description: "Password required.",
    images: [],
  },
};
export default async function GuestProject({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params,
    project = await sharedProject(token);
  if (!project) return <PasswordGate token={token} />;
  const files = webLink(project.files),
    invoice = webLink(project.invoice);
  return (
    <main id="main" className="wrap workspace guest-project">
      <header className="workspace-heading">
        <div>
          <p className="label">Private project</p>
          <h1>{project.title}</h1>
        </div>
        <form action={lock.bind(null, token)}>
          <button className="quiet-button">Lock project</button>
        </form>
      </header>
      <section className="workspace-card">
        <span className="status-chip">{project.status}</span>
        {project.description && (
          <p className="guest-description">{project.description}</p>
        )}
        <h2>Project files</h2>
        {files ? (
          <a
            className="resource-link"
            href={files}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="file" />
            Open project files
          </a>
        ) : (
          <p className="muted">
            Jake will add your files here when they’re ready.
          </p>
        )}
        {invoice && (
          <a
            className="resource-link"
            target="_blank"
            rel="noopener noreferrer"
            href={invoice}
          >
            <Icon name="invoice" />
            View invoice
          </a>
        )}
      </section>
    </main>
  );
}
