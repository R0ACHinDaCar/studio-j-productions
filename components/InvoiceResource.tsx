import { Icon } from "./Icon";

export function InvoiceResource({
  href,
  paid,
}: {
  href: string | null;
  paid: boolean;
}) {
  const badge = paid && <span className="status-chip invoice-paid">Paid</span>;
  if (!href)
    return paid ? (
      <p className="payment-status">Payment status {badge}</p>
    ) : null;
  return (
    <a
      className="resource-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Icon name="invoice" /> View invoice {badge}
    </a>
  );
}
