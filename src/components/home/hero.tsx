import Link from "next/link";
import { MapPin } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { StoreSettings } from "@/server/store-settings";
import { LaptopRequestCard } from "./laptop-request-card";

export function Hero({ settings }: { settings: StoreSettings }) {
  return (
    <section className="relative overflow-hidden bg-brand-navy text-white">
      {/* Quiet structural lines that echo the circuit mark in the logo. */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 hidden size-[34rem] text-white/[0.06] lg:block"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      >
        <circle cx="100" cy="100" r="98" />
        <circle cx="100" cy="100" r="74" />
        <path d="M100 2v40M100 158v40M2 100h40M158 100h40M30 30l28 28M142 142l28 28" />
      </svg>

      <Container className="relative grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:py-20">
        <div>
          <h1 className="font-wider text-[2.1rem] leading-[1.05] font-extrabold text-balance sm:text-5xl lg:text-[3.6rem]">
            Laptops from all the major brands, from a shop you can walk into
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            Dell, HP, Lenovo, Apple and more: laptops, desktops and accessories,
            with repairs and warranty support from the same shop.
          </p>
          <div className="mt-8 flex flex-col gap-3 xs:flex-row">
            <Link prefetch href="/shop" className={buttonClasses("primary", "lg", "bg-white !text-brand-navy hover:!bg-brand-blue-soft")}>
              Browse laptops
            </Link>
            <Link prefetch href="/repairs" className={buttonClasses("ghost-light", "lg")}>
              Repairs and services
            </Link>
          </div>
          <p className="mt-8 flex items-center gap-2 text-sm text-white/70">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {settings.addressLine}
          </p>
        </div>

        <LaptopRequestCard whatsappNumber={settings.whatsappNumber} />
      </Container>
    </section>
  );
}
