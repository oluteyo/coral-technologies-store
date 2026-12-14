import Link from "next/link";
import { Headset, ShieldCheck, ShoppingBag, Truck, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";

/**
 * The Intech reference's four trust cards, in order: Free Delivery, Genuine
 * Products, Warranty Support, Customer Support. Only claims Coral
 * Technologies can actually support — no ratings, awards or guarantees
 * beyond each listing.
 */
const promises: { icon: LucideIcon; title: string; body: string; href?: string }[] = [
  { icon: Truck, title: "Free Delivery", body: "Pickup in Nairobi, with delivery confirmed on WhatsApp.", href: "/delivery" },
  { icon: ShoppingBag, title: "Genuine Products", body: "Specifications, condition and pricing as they really are." },
  { icon: ShieldCheck, title: "Warranty Support", body: "The warranty for each product is shown on its page.", href: "/warranty" },
  { icon: Headset, title: "Customer Support", body: "Call or message us before and after you buy.", href: "/contact" },
];

/**
 * Trust section: four compact cards, each its own bordered box with a solid
 * orange icon circle. The icon sits centred above its own title and body
 * (not beside them) so a longer body line never pulls the icon down next to
 * it — the card reads top-to-bottom: icon, then title, then body.
 */
export function WhyCoral() {
  return (
    <section aria-labelledby="why-heading" className="pt-10 sm:pt-14">
      <Container>
        <h2 id="why-heading" className="sr-only">
          Why shop with Coral Technologies
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, body, href }) => {
            const content = (
              <>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#f26a1f] text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  {/* Fixed colours, not text-ink/text-ink-muted: the card itself is
                      pinned to bg-white per the reference, and those tokens would
                      go near-white in dark mode and disappear against it. */}
                  <span className="block font-bold text-[#111318]">{title}</span>
                  <span className="mt-1 block text-sm text-[#4b5160]">{body}</span>
                </span>
              </>
            );
            return (
              <li key={title} className="rounded-xl border border-[#e3e4e8] bg-white p-4 text-center shadow-card">
                {href ? (
                  <Link href={href} className="flex flex-col items-center gap-2 hover:underline">
                    {content}
                  </Link>
                ) : (
                  <div className="flex flex-col items-center gap-2">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
