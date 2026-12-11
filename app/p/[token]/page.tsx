import "@/app/client-access.css";
import { ProofPanel } from "@/components/ProofPanel";
import { sharedProject } from "@/lib/guest";
import { PasswordGate } from "@/components/PasswordGate";
import { Icon } from "@/components/Icon";
import { ProjectBalance } from "@/components/ProjectBalance";
import { InvoiceResource } from "@/components/InvoiceResource";
import { formatDate } from "@/lib/project-dates";
import { webLink } from "@/lib/studio";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private project",
  robots: { index: false, follow: false },
  referrer: "same-origin" as const,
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
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { token } = await params,
    project = await sharedProject(token);
  if (!project)
    return <PasswordGate token={token} notice={(await searchParams).notice} />;
  const cover = project.hasCover
    ? "/p/" + token + "/cover"
    : webLink(project.legacyCover);
  const files = webLink(project.files),
    invoice = project.hasInvoiceFile
      ? "/p/" + token + "/invoice"
      : webLink(project.invoice);
  return (
    <main id="main" className="wrap workspace guest-project">
      <header className="workspace-heading">
        <div>
          <p className="label">Private project</p>
          <h1>{project.title}</h1>
        </div>
        <form method="post" action={"/p/" + token + "/access"}>
          <input type="hidden" name="operation" value="lock" />
          <button className="quiet-button">Lock project</button>
        </form>
      </header>
      <section className="workspace-card">
        {cover && (
          <img
            className="guest-cover"
            src={cover}
            alt=""
            referrerPolicy="no-referrer"
          />
        )}
        <span className="status-chip">{project.status}</span>
        {project.completionDate && (
          <p className="completion-date">
            Projected completion ·{" "}
            <time dateTime={project.completionDate}>
              {formatDate(project.completionDate)}
            </time>
          </p>
        )}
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
        {(invoice || project.amountDueCents != null) && <h2>Invoice</h2>}
        {project.amountDueCents != null && (
          <ProjectBalance cents={project.amountDueCents} />
        )}
        <InvoiceResource
          href={invoice}
          paid={project.invoicePaid}
          paidOn={project.paidOn}
        />
      </section>
      <ProofPanel key={token} guestToken={token} />
    </main>
  );
}
