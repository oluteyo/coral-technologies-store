import Link from "next/link";
import { BadgeCheck, Wrench } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { repairQuotePromise, repairServices } from "@/config/services";

export function RepairsPromo({ whatsappNumber }: { whatsappNumber: string }) {
  return (
    <section aria-labelledby="repairs-heading" className="bg-mist py-14 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-16">
        <div>
          <span className="flex size-12 items-center justify-center rounded-xl bg-brand-navy text-white">
            <Wrench className="size-6" aria-hidden="true" />
          </span>
          <h2
            id="repairs-heading"
            className="mt-5 font-wide text-2xl font-extrabold text-brand-navy sm:text-[1.9rem]"
          >
            Laptop giving you trouble? Bring it in.
          </h2>
          <p className="mt-3 max-w-lg text-ink-muted">
            We repair and service laptops of all the brands we sell, and handle
            warranty claims for machines bought from us. Describe the problem on
            WhatsApp and we&apos;ll tell you what to expect before you come.
          </p>
          <p className="mt-4 flex items-center gap-2 font-semibold text-brand-navy">
            <BadgeCheck className="size-5 shrink-0 text-brand-blue" aria-hidden="true" />
            {repairQuotePromise}
          </p>
          <div className="mt-6 flex flex-col gap-3 xs:flex-row">
            <a
              href={buildWhatsAppUrl(
                whatsappNumber,
                "Hello Coral Technologies, I need a laptop repair. The problem is: ",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("whatsapp", "lg")}
            >
              <WhatsAppIcon />
              Describe the problem
            </a>
            <Link href="/repairs" className={buttonClasses("secondary", "lg")}>
              See repair services
            </Link>
          </div>
        </div>

        <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
          {repairServices.map((s) => (
            <li key={s.title} className="bg-surface p-5">
              <h3 className="font-semibold text-brand-navy">{s.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{s.detail}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
