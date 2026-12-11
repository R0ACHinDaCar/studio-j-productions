import { formatAmountDue } from "@/lib/studio";

export function ProjectBalance({ cents }: { cents: number | null }) {
  return (
    <dl className="project-balance">
      <dt>Amount due</dt>
      <dd>{cents == null ? "Not shared yet" : formatAmountDue(cents)}</dd>
    </dl>
  );
}
