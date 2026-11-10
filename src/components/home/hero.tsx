import Image, { type ImageLoaderProps } from "next/image";
import Link from "next/link";
import { MapPin, ShieldCheck } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cloudinaryBaseUrl } from "@/lib/storage/cloudinary";
import type { DepartmentSummary } from "@/server/catalog";
import type { StoreSettings } from "@/server/store-settings";

/**
 * Homepage hero. Headline, text, both buttons and the photo are set in
 * Admin → Website. Without a chosen photo, the hero shows real product photos
 * from the shop (laptop, phone, TV); with none uploaded yet, an original line
 * drawing of a laptop and phone.
 */
export function Hero({ settings, summaries }: { settings: StoreSettings; summaries: DepartmentSummary[] }) {
  const { hero } = settings;
  const base = cloudinaryBaseUrl();
  const products = ["laptops", "smartphones", "tvs", "monitors", "sound-bars"]
    .map((slug) => summaries.find((s) => s.slug === slug)?.highlight)
    .filter((p): p is NonNullable<typeof p> => !!p?.image)
    .slice(0, 3);

  return (
    <section aria-labelledby="hero-heading" className="bg-paper">
      <Container className="py-4 sm:py-6">
        <div className="relative grid overflow-hidden rounded-2xl bg-brand-navy-deep text-white lg:grid-cols-[1.05fr_1fr]">
          <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-20">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90">
              <span className="size-1.5 rounded-full bg-brand-red" aria-hidden="true" />
              Coral Technologies
            </p>
            <h1 id="hero-heading" className="mt-5 font-wider text-[2.3rem] leading-[1.02] font-extrabold text-balance sm:text-5xl lg:text-[3.7rem]">
              {hero.title}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">{hero.text}</p>
            <div className="mt-8 flex flex-col gap-3 xs:flex-row">
              <Link prefetch href={hero.primary.href} className={buttonClasses("light", "lg")}>
                {hero.primary.label}
              </Link>
              <Link prefetch href={hero.secondary.href} className={buttonClasses("ghost-light", "lg")}>
                {hero.secondary.label}
              </Link>
            </div>
            <ul className="mt-10 flex flex-col gap-2 text-sm text-white/70 sm:flex-row sm:gap-6">
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                Pickup at {settings.addressLine.split(",")[0]}
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                Clear specifications, prices in KES
              </li>
            </ul>
          </div>

          <div className="relative min-h-56 sm:min-h-80 lg:min-h-full">
            {hero.imagePublicId && base ? (
              <Image
                loader={({ width, quality }: ImageLoaderProps) => `${base}/f_auto,q_${quality ?? "auto"},c_fill,g_auto,w_${width},ar_4:3/${hero.imagePublicId}`}
                src={hero.imagePublicId}
                alt={hero.imageAlt}
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            ) : products.length ? (
              <ProductCollage products={products} />
            ) : (
              <DeviceDrawing />
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

type Highlight = NonNullable<DepartmentSummary["highlight"]>;

/** Up to three real product photos on soft panels, overlapping slightly. */
function ProductCollage({ products }: { products: Highlight[] }) {
  const spots = [
    "left-[6%] top-[10%] w-[58%] rotate-[-2deg]",
    "right-[5%] top-[22%] w-[40%] rotate-[3deg]",
    "left-[30%] bottom-[6%] w-[44%] rotate-[1deg]",
  ];
  return (
    <div className="absolute inset-0">
      <div aria-hidden="true" className="absolute -right-24 -bottom-24 size-[28rem] rounded-full bg-brand-blue/40 blur-3xl" />
      {products.map((p, i) => (
        <Link
          key={p.id}
          href={`/product/${p.slug}`}
          className={`absolute aspect-[4/3] overflow-hidden rounded-xl bg-white shadow-[var(--shadow-menu)] transition-transform hover:-translate-y-1 motion-reduce:transition-none ${spots[i]}`}
        >
          <ProductImage
            baseUrl={p.image?.baseUrl}
            publicId={p.image?.publicId}
            alt={p.image?.alt ?? p.name}
            sizes="(min-width: 1024px) 28vw, 60vw"
            priority={i === 0}
            kind={p.category.kind}
            className="p-4"
          />
        </Link>
      ))}
    </div>
  );
}

/** An original line drawing of a laptop and a phone, in the shop's colours. */
function DeviceDrawing() {
  return (
    <svg viewBox="0 0 480 360" className="absolute inset-0 h-full w-full" role="img" aria-label="Illustration of a laptop and a smartphone">
      <defs>
        <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d4fbf" />
          <stop offset="1" stopColor="#06389b" />
        </linearGradient>
      </defs>
      <circle cx="330" cy="230" r="170" fill="#0a2f7a" opacity="0.55" />
      <g transform="translate(70 90)">
        <rect x="0" y="0" width="270" height="170" rx="12" fill="#0b1b3f" stroke="#c9d6f2" strokeOpacity="0.5" />
        <rect x="12" y="12" width="246" height="146" rx="6" fill="url(#screen)" />
        <path d="M32 120h120M32 136h80" stroke="#fff" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
        <rect x="32" y="36" width="70" height="56" rx="6" fill="#fff" fillOpacity="0.14" />
        <path d="M-24 178h318l-18 18H-6z" fill="#dfe7f6" />
        <rect x="108" y="180" width="54" height="5" rx="2.5" fill="#9fb0d2" />
      </g>
      <g transform="translate(320 120) rotate(6)">
        <rect x="0" y="0" width="92" height="180" rx="16" fill="#0b1b3f" stroke="#c9d6f2" strokeOpacity="0.5" />
        <rect x="7" y="9" width="78" height="162" rx="10" fill="#fff" />
        <rect x="16" y="22" width="60" height="44" rx="6" fill="#e6edfa" />
        <path d="M18 84h56M18 98h40M18 112h48" stroke="#06389b" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
        <rect x="18" y="140" width="56" height="16" rx="8" fill="#bd0908" />
      </g>
    </svg>
  );
}
