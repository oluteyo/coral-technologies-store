import Link from "next/link";
import { Headset, ShieldCheck, ShoppingBag, Truck, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";

/**
 * The mockup's four trust items, in order: Genuine Products, Warranty
 * Support, Fast Delivery, Customer Support. Only claims Coral Technologies
 * can actually support — no ratings, awards or guarantees beyond each
 * listing.
 */
const promises: { icon: LucideIcon; title: string; body: string; href?: string }[] = [
  { icon: ShoppingBag, title: "Genuine Products", body: "Specifications, condition and pricing as they really are." },
  { icon: ShieldCheck, title: "Warranty Support", body: "The warranty for each product is shown on its page.", href: "/warranty" },
  { icon: Truck, title: "Fast Delivery", body: "Pickup in Nairobi, with delivery confirmed on WhatsApp.", href: "/delivery" },
  { icon: Headset, title: "Customer Support", body: "Call or message us before and after you buy.", href: "/contact" },
];

/** Trust section: a light four-column band with a simple blue icon, bold heading and short text each. */
export function WhyCoral() {
  return (
    <section aria-labelledby="why-heading" className="pt-12 sm:pt-16">
      <h2 id="why-heading" className="sr-only">
        Why shop with Coral Technologies
      </h2>
      <div className="border-y border-line bg-mist">
        <Container>
          <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
            {promises.map(({ icon: Icon, title, body, href }) => {
              const content = (
                <>
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-blue">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-bold text-ink">{title}</span>
                    <span className="mt-0.5 block text-sm text-ink-muted">{body}</span>
                  </span>
                </>
              );
              return (
                <li key={title} className="flex items-center gap-4 px-2 py-6 sm:justify-center sm:px-6">
                  {href ? (
                    <Link href={href} className="flex items-center gap-4 hover:underline">
                      {content}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Container>
      </div>
    </section>
  );
}
