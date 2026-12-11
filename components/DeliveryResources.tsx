import { Icon } from "./Icon";
import type { deliveryLinks } from "@/lib/delivery";

export function DeliveryResources({
  links,
}: {
  links: ReturnType<typeof deliveryLinks>;
}) {
  return (
    <>
      {links.map((link) => (
        <a
          key={link.icon}
          className="resource-link"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name={link.icon} /> {link.label}
        </a>
      ))}
    </>
  );
}
