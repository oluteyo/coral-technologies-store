import type { Metadata } from "next";
import { MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { buildWhatsAppUrl, googleMapsUrl } from "@/lib/whatsapp";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Call, WhatsApp or visit Coral Technologies at Mithoo Business Centre, Second Floor, Shop S17. Phone 0714 596 891.",
};

export default async function ContactPage() {
  const s = await getStoreSettings();

  const channels = [
    {
      icon: <WhatsAppIcon className="size-6" />,
      title: "WhatsApp",
      body: "Fastest for stock, prices and repair questions.",
      action: (
        <a
          href={buildWhatsAppUrl(s.whatsappNumber, "Hello Coral Technologies, ")}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("whatsapp", "md", "w-full")}
        >
          Chat on WhatsApp
        </a>
      ),
    },
    {
      icon: <Phone className="size-6" aria-hidden="true" />,
      title: "Phone",
      body: s.phoneDisplay,
      action: (
        <a href={`tel:${s.phoneE164}`} className={buttonClasses("primary", "md", "w-full")}>
          Call the shop
        </a>
      ),
    },
    {
      icon: <MapPin className="size-6" aria-hidden="true" />,
      title: "Shop",
      body: s.addressLine,
      action: (
        <a
          href={googleMapsUrl(s.addressLine)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("secondary", "md", "w-full")}
        >
          Get directions
        </a>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Contact us"
        description="Ask about stock, prices, repairs or an order you've placed."
        crumbs={[{ href: "/contact", label: "Contact us" }]}
      />
      <Container className="py-10 sm:py-14">
        <ul className="grid gap-4 md:grid-cols-3">
          {channels.map((c) => (
            <li
              key={c.title}
              id={c.title === "Shop" ? "visit" : undefined}
              className="flex scroll-mt-48 flex-col rounded-2xl border border-line bg-surface p-6"
            >
              <span className="text-brand-blue">{c.icon}</span>
              <h2 className="mt-4 font-wide text-lg font-bold text-brand-navy">{c.title}</h2>
              <p className="mt-1 mb-6 flex-1 text-ink-muted">{c.body}</p>
              {c.action}
            </li>
          ))}
        </ul>
        {s.email ? (
          <p className="mt-8 text-ink-muted">
            Email: <a className="font-medium text-brand-blue underline" href={`mailto:${s.email}`}>{s.email}</a>
          </p>
        ) : null}
      </Container>
    </>
  );
}
