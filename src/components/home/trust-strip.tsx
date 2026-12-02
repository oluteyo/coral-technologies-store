import { Award, ShieldCheck, Store, Truck } from "lucide-react";
import { Container } from "@/components/ui/container";

/** Compact, scannable reassurance placed directly below the homepage banner. */
export function TrustStrip() {
  const items = [
    { icon: ShieldCheck, title: "Quality assured", text: "Checked before listing" },
    { icon: Award, title: "Warranty shown", text: "On eligible products" },
    { icon: Truck, title: "Pickup or delivery", text: "Choose at checkout" },
    { icon: Store, title: "Visit the shop", text: "Mithoo Business Centre" },
  ];

  return (
    <section aria-label="Why shop with Coral" className="pt-4 sm:pt-5">
      <Container>
        <ul className="grid overflow-hidden rounded-2xl border border-line bg-paper sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex min-w-0 items-center gap-3 border-b border-line p-4 last:border-b-0 sm:nth-[2n]:border-l lg:border-b-0 lg:border-r lg:last:border-r-0 lg:nth-[2n]:border-l-0">
              <Icon className="size-6 shrink-0 text-brand-blue" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-ink">{title}</span>
                <span className="block truncate text-xs text-ink-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}