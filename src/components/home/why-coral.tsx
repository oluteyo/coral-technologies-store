import Link from "next/link";
import { FileText, Headset, ListChecks, MessageCircle, ShieldCheck, Wrench, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";

/** Only what the shop actually does; no ratings, awards or guarantees beyond each listing. */
const promises: { icon: LucideIcon; title: string; body: string; href?: string }[] = [
  { icon: FileText, title: "Genuine product information", body: "Processor, generation, RAM, storage and graphics listed as they are." },
  { icon: ListChecks, title: "Clear condition", body: "Every listing says whether it's new, ex-UK, refurbished or used." },
  { icon: ShieldCheck, title: "Warranty information", body: "The warranty for each product is shown on its page.", href: "/warranty" },
  { icon: Headset, title: "Customer support", body: "Call or message the shop before and after you buy.", href: "/contact" },
  { icon: Wrench, title: "Laptop repairs", body: "We tell you the cost before any work starts.", href: "/repairs" },
  { icon: MessageCircle, title: "WhatsApp ordering", body: "Order on WhatsApp and we confirm everything with you." },
];

/** "The Coral promise": the shop's real services, in one quiet band. */
export function WhyCoral() {
  return (
    <section aria-labelledby="why-heading" className="pt-12 sm:pt-16">
      <Container>
        <div className="rounded-lg bg-mist px-5 py-8 sm:px-8 sm:py-10">
          <h2 id="why-heading" className="font-wider text-[1.4rem] font-extrabold text-ink sm:text-[1.75rem]">
            The Coral Technologies promise
          </h2>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {promises.map(({ icon: Icon, title, body, href }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-blue">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-bold text-ink">
                    {href ? (
                      <Link href={href} className="hover:underline">
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-muted">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
