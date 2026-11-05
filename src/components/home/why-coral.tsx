import { MessageCircle, ShieldCheck, Store, Wrench, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

const reasons: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Store,
    title: "A real shop you can visit",
    body: "See and try a laptop at Mithoo Business Centre before you pay for it.",
  },
  {
    icon: ShieldCheck,
    title: "Warranty support",
    body: "Each listing states its warranty, and we handle claims at the shop.",
  },
  {
    icon: Wrench,
    title: "Repairs under the same roof",
    body: "The people who sold you the laptop can service it later.",
  },
  {
    icon: MessageCircle,
    title: "Straight answers on WhatsApp",
    body: "Ask about stock, specs or condition and get a reply from the shop.",
  },
];

export function WhyCoral() {
  return (
    <section aria-labelledby="why-heading" className="py-14 sm:py-20">
      <Container>
        <SectionHeading id="why-heading" title="Why buy from Coral Technologies" />
        <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ icon: Icon, title, body }) => (
            <li key={title} className="border-t-2 border-brand-navy pt-5">
              <Icon className="size-6 text-brand-blue" aria-hidden="true" />
              <h3 className="mt-3 font-wide font-bold text-brand-navy">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
