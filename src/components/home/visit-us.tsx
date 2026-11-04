import { MapPin, Phone } from "lucide-react";
import { buildWhatsAppUrl, googleMapsUrl } from "@/lib/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import type { StoreSettings } from "@/server/store-settings";

export function VisitUs({ settings }: { settings: StoreSettings }) {
  return (
    <section aria-labelledby="visit-heading" className="border-t border-line bg-mist py-14 sm:py-20">
      <Container className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <h2
            id="visit-heading"
            className="font-wide text-2xl font-extrabold text-brand-navy sm:text-[1.9rem]"
          >
            Visit the shop
          </h2>
          <p className="mt-3 max-w-md text-ink-muted">
            Come and see the laptops in person, or bring one in for repair.
            Message us first if you want a particular model set aside.
          </p>
          <div className="mt-6 flex flex-col gap-3 xs:flex-row">
            <a
              href={googleMapsUrl(settings.addressLine)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("primary", "lg")}
            >
              <MapPin className="size-5" aria-hidden="true" />
              Get directions
            </a>
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("secondary", "lg")}
            >
              <WhatsAppIcon />
              WhatsApp us
            </a>
          </div>
        </div>

        <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line">
          <div className="bg-surface p-5 sm:p-6">
            <dt className="text-sm font-medium text-ink-subtle">Address</dt>
            <dd className="mt-1 font-wide text-lg font-bold text-brand-navy">
              {settings.addressLine}
            </dd>
          </div>
          <div className="bg-surface p-5 sm:p-6">
            <dt className="text-sm font-medium text-ink-subtle">Phone</dt>
            <dd className="mt-1">
              <a
                href={`tel:${settings.phoneE164}`}
                className="inline-flex items-center gap-2 font-wide text-lg font-bold text-brand-navy hover:text-brand-blue"
              >
                <Phone className="size-4" aria-hidden="true" />
                <span className="tabular">{settings.phoneDisplay}</span>
              </a>
            </dd>
          </div>
          <div className="bg-surface p-5 sm:p-6">
            <dt className="text-sm font-medium text-ink-subtle">WhatsApp</dt>
            <dd className="mt-1 font-wide text-lg font-bold text-brand-navy tabular">
              +{settings.whatsappNumber}
            </dd>
          </div>
        </dl>
      </Container>
    </section>
  );
}
