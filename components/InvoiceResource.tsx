import { formatDate } from "@/lib/project-dates";
import { Icon } from "./Icon";

export function InvoiceResource({
  href,
  paid,
  paidOn,
}: {
  href: string | null;
  paid: boolean;
  paidOn?: string | null;
}) {
  const badge = paid && <span className="status-chip invoice-paid">Paid</span>;
  const date = paid && paidOn && (
    <time dateTime={paidOn} className="invoice-date">
      {formatDate(paidOn)}
    </time>
  );
  if (!href)
    return paid ? (
      <p className="payment-status">
        Payment status {badge} {date}
      </p>
    ) : null;
  return (
    <div className="invoice-resource">
      <a
        className="resource-link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon name="invoice" /> View invoice {badge} {date}
      </a>
      {href.startsWith("/") && (
        <a
          className="invoice-download"
          href={href + "?download=1"}
          download="project-invoice.pdf"
        >
          Download PDF
        </a>
      )}
    </div>
  );
}
