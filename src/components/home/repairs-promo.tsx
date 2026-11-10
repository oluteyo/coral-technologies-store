import Link from "next/link";
import { AppWindow, BadgeCheck, Battery, Cpu, Keyboard, Laptop, MonitorCog, Sparkles, type LucideIcon } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { repairQuotePromise } from "@/config/services";

const services: { icon: LucideIcon; title: string }[] = [
  { icon: Laptop, title: "Laptop repairs" },
  { icon: MonitorCog, title: "Screen replacement" },
  { icon: Keyboard, title: "Keyboard repairs" },
  { icon: Battery, title: "Battery and charging repairs" },
  { icon: Cpu, title: "RAM and SSD upgrades" },
  { icon: AppWindow, title: "Windows and software support" },
  { icon: Sparkles, title: "Laptop cleaning and maintenance" },
];

/** Services band: what the workshop does, and the confirmed quotation policy. */
export function RepairsPromo({ whatsappNumber }: { whatsappNumber: string }) {
  return (
    <section aria-labelledby="repairs-heading" className="py-14 sm:py-20">
      <Container>
        <div className="grid gap-10 overflow-hidden rounded-2xl bg-brand-navy-deep p-6 text-white sm:p-10 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14 lg:p-14">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-white/60 uppercase">Repairs and services</p>
            <h2 id="repairs-heading" className="mt-3 font-wider text-3xl font-extrabold text-balance sm:text-4xl">
              Laptop giving you trouble? Bring it in.
            </h2>
            <p className="mt-4 flex items-start gap-2.5 text-lg font-semibold">
              <BadgeCheck className="mt-0.5 size-6 shrink-0 text-white" aria-hidden="true" />
              {repairQuotePromise}
            </p>
            <div className="mt-8 flex flex-col gap-3 xs:flex-row">
              <a
                href={buildWhatsAppUrl(whatsappNumber, "Hello Coral Technologies, I need a repair. The problem is: ")}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("whatsapp", "lg")}
              >
                <WhatsAppIcon />
                Describe the problem
              </a>
              <Link prefetch href="/repairs" className={buttonClasses("ghost-light", "lg")}>
                See repair services
              </Link>
            </div>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {services.map(({ icon: Icon, title }) => (
              <li key={title} className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-4 py-3.5 ring-1 ring-white/10">
                <Icon className="size-5 shrink-0 text-white/80" aria-hidden="true" />
                <span className="font-medium">{title}</span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
