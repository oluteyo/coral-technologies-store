import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { buildWhatsAppUrl, googleMapsUrl } from "@/lib/whatsapp";
import { getStoreSettings } from "@/server/store-settings";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { Logo } from "./logo";
import { companyNav, departmentNav, legalNav, supportNav, type NavLink } from "./nav-links";

/**
 * Footer: shop departments, customer support, company pages and how to
 * reach the shop. (A newsletter and social links can be added here once
 * they are set up; nothing is shown until then.)
 */
export async function SiteFooter() {
  const s = await getStoreSettings();

  return (
    <footer className="mt-auto bg-brand-navy-deep text-white/75">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.3fr] lg:py-16">
        <div className="max-w-xs">
          <Logo tone="light" />
          <p className="mt-5 text-sm leading-relaxed">
            Laptops, smartphones and electronics with clear specifications and prices in Kenya shillings, plus repairs and
            support from our shop.
          </p>
          <a
            href={buildWhatsAppUrl(s.whatsappNumber, "Hello Coral Technologies, I have a question.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-semibold text-white hover:bg-whatsapp-hover"
          >
            <WhatsAppIcon className="size-5" />
            Chat on WhatsApp
          </a>
        </div>

        <FooterList title="Shop" links={departmentNav} />
        <FooterList title="Customer support" links={supportNav} />
        <FooterList title="Company" links={[...companyNav, ...legalNav]} />

        <div>
          <h2 className="font-wide text-sm font-bold text-white">Visit or contact us</h2>
          <ul className="mt-4 space-y-3.5 text-sm">
            <li>
              <a href={googleMapsUrl(s.addressLine)} target="_blank" rel="noopener noreferrer" className="flex gap-2.5 hover:text-white">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {s.addressLine}
              </a>
            </li>
            <li>
              <a href={`tel:${s.phoneE164}`} className="flex gap-2.5 hover:text-white">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {s.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={buildWhatsAppUrl(s.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-2.5 hover:text-white"
              >
                <WhatsAppIcon className="mt-0.5 size-4 shrink-0" />
                WhatsApp +{s.whatsappNumber}
              </a>
            </li>
          </ul>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs text-white/55 sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> {s.storeName}. All prices in Kenya shillings (KES).
          </p>
          <p>Brand names and logos belong to their owners.</p>
        </Container>
      </div>
    </footer>
  );
}

function FooterList({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <div>
      <h2 className="font-wide text-sm font-bold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link prefetch={false} href={l.href} className="hover:text-white hover:underline">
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
