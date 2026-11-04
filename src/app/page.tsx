import Image from "next/image";
import { siteConfig } from "@/config/site";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

/**
 * Stage 1 holding page. It is replaced by the real storefront in Stage 2.
 * Every control here works: the call and WhatsApp links go to the shop.
 */
export default function HomePage() {
  const whatsappUrl = buildWhatsAppUrl(
    siteConfig.whatsappNumber,
    "Hello Coral Technologies, I'd like to ask about a laptop.",
  );

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-surface-muted px-4 py-16">
      <div className="w-full max-w-xl rounded-2xl border border-line bg-surface p-8 text-center shadow-sm sm:p-10">
        <Image
          src="/brand/coral-logo-512.webp"
          alt="Coral Technologies logo"
          width={160}
          height={160}
          priority
          className="mx-auto"
        />
        <h1 className="mt-6 text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
          Our online store is on the way
        </h1>
        <p className="mt-3 text-ink-muted">
          {siteConfig.tagline}. Visit us at {siteConfig.location.building},{" "}
          {siteConfig.location.floor}, {siteConfig.location.shop}, or reach us
          directly.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-brand-blue px-5 py-3 font-semibold text-white transition-colors hover:bg-brand-navy"
          >
            Chat on WhatsApp
          </a>
          <a
            href={`tel:${siteConfig.phone.tel}`}
            className="rounded-lg border border-brand-red px-5 py-3 font-semibold text-brand-red transition-colors hover:bg-brand-red hover:text-white"
          >
            Call {siteConfig.phone.display}
          </a>
        </div>
      </div>
    </main>
  );
}
