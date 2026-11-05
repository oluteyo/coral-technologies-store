import type { Metadata } from "next";
import { BadgeCheck, ShieldCheck, Wrench } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { repairQuotePromise, repairServices } from "@/config/services";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "Laptop repairs and services",
  description:
    "Laptop repairs, upgrades, maintenance and warranty support at Coral Technologies, Mithoo Business Centre, Second Floor, Shop S17.",
};

const steps = [
  {
    title: "Describe the problem",
    body: "Send us a WhatsApp message with the laptop model and what's wrong. Photos help.",
  },
  {
    title: "Bring it to the shop",
    body: `We examine the laptop and explain the fault. ${repairQuotePromise}`,
  },
  {
    title: "Collect it when it's ready",
    body: "We message you when the repair is done so you can pick it up.",
  },
];

export default async function RepairsPage() {
  const s = await getStoreSettings();
  const repairUrl = buildWhatsAppUrl(
    s.whatsappNumber,
    "Hello Coral Technologies, I need a laptop repair.\nLaptop model: \nProblem: ",
  );

  return (
    <>
      <PageHeader
        title="Repairs and services"
        description="Repairs, upgrades and maintenance for laptops and desktops, plus warranty support for machines bought from us."
        crumbs={[{ href: "/repairs", label: "Repairs and services" }]}
      />

      <Container className="grid gap-12 py-10 sm:py-14 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="mb-10 flex items-start gap-3 rounded-xl border border-brand-blue/25 bg-brand-blue-soft p-4 text-brand-navy sm:items-center sm:p-5">
            <BadgeCheck className="size-6 shrink-0 text-brand-blue" aria-hidden="true" />
            <span className="font-wide text-lg font-bold">{repairQuotePromise}</span>
          </p>
          <h2 className="font-wide text-2xl font-extrabold text-brand-navy">What we fix</h2>
          <ul className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
            {repairServices.map((r) => (
              <li key={r.title} className="flex gap-3 bg-surface p-5">
                <Wrench className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-brand-navy">{r.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{r.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          <h2 className="mt-12 font-wide text-2xl font-extrabold text-brand-navy">How it works</h2>
          {/* A real sequence, so it is numbered. */}
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title}>
                <span className="flex size-9 items-center justify-center rounded-full bg-brand-navy font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 font-semibold text-brand-navy">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>

        <aside className="h-fit rounded-2xl bg-brand-navy p-6 text-white sm:p-8 lg:sticky lg:top-40">
          <h2 className="font-wide text-xl font-extrabold">Book a repair</h2>
          <p className="mt-2 text-white/75">
            Tell us the model and the problem and we&apos;ll reply on WhatsApp.
          </p>
          <a
            href={repairUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("whatsapp", "lg", "mt-6 w-full")}
          >
            <WhatsAppIcon />
            Message us on WhatsApp
          </a>
          <a
            href={`tel:${s.phoneE164}`}
            className={buttonClasses("ghost-light", "lg", "mt-3 w-full")}
          >
            Call {s.phoneDisplay}
          </a>
          <div className="mt-8 flex gap-3 border-t border-white/15 pt-6 text-sm text-white/75">
            <ShieldCheck className="size-5 shrink-0 text-white" aria-hidden="true" />
            <p>
              Bought your laptop from us? Bring your receipt or order reference
              for warranty support.
            </p>
          </div>
        </aside>
      </Container>
    </>
  );
}
