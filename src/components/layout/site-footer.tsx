import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { buildWhatsAppUrl, googleMapsUrl } from "@/lib/whatsapp";
import { getActiveCategories, getBrands } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { Logo } from "./logo";
import { companyNav, legalNav, shopNav } from "./nav-links";

export async function SiteFooter() {
  const [s, categories, brands] = await Promise.all([getStoreSettings(), getActiveCategories(), getBrands()]);

  return (
    <footer className="mt-auto bg-brand-navy text-white/80">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:py-16">
        <div className="max-w-xs">
          <Logo tone="light" />
          <p className="mt-4 text-sm leading-relaxed">
            {s.tagline}. Sales, repairs and warranty support from our shop at{" "}
            {s.addressLine}.
          </p>
        </div>

        <FooterList title="Shop" links={shopNav(categories, brands)} />
        <FooterList title="Coral Technologies" links={[...companyNav, ...legalNav]} />

        <div>
          <h2 className="font-wide text-sm font-bold text-white">Visit or contact us</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a
                href={googleMapsUrl(`${s.addressLine}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-2 hover:text-white"
              >
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {s.addressLine}
              </a>
            </li>
            <li>
              <a href={`tel:${s.phoneE164}`} className="flex gap-2 hover:text-white">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {s.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={buildWhatsAppUrl(s.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-2 hover:text-white"
              >
                <WhatsAppIcon className="mt-0.5 size-4 shrink-0" />
                WhatsApp +{s.whatsappNumber}
              </a>
            </li>
          </ul>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs text-white/60 sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> {s.storeName}. All prices in Kenya shillings (KES).
          </p>
          <p>Brand names are trademarks of their respective owners.</p>
        </Container>
      </div>
    </footer>
  );
}

function FooterList({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h2 className="font-wide text-sm font-bold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link prefetch href={l.href} className="hover:text-white hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
