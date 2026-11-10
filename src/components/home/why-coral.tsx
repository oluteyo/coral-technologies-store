import { BadgeCheck, FileText, MessageCircle, ReceiptText, ShieldCheck, Store, Wrench, Headset, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

/** Only promises the shop makes today; no certifications or guarantees beyond the listing. */
const reasons: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: BadgeCheck, title: "Quality products", body: "Laptops, phones and electronics from the major brands, checked before sale." },
  { icon: FileText, title: "Clear specifications", body: "Processor, generation, RAM, storage and condition listed for every product." },
  { icon: ReceiptText, title: "Transparent pricing", body: "Prices in Kenya shillings. Delivery is shown before you order." },
  { icon: ShieldCheck, title: "Warranty information", body: "Each listing shows its warranty, and we handle claims at the shop." },
  { icon: Wrench, title: "Professional repairs", body: "Screens, keyboards, batteries, upgrades and software support." },
  { icon: Headset, title: "Customer support", body: "Call or message the shop before and after you buy." },
  { icon: MessageCircle, title: "WhatsApp ordering", body: "Place your order on WhatsApp and we confirm it with you." },
  { icon: Store, title: "Store pickup", body: "Collect from our shop at Mithoo Business Centre." },
];

export function WhyCoral() {
  return (
    <section aria-labelledby="why-heading" className="bg-paper py-14 sm:py-20">
      <Container>
        <SectionHeading id="why-heading" title="Why choose Coral Technologies?" />
        <ul className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ icon: Icon, title, body }) => (
            <li key={title} className="bg-surface p-6">
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-blue-soft text-brand-blue">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-wide font-bold text-brand-navy-deep">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
