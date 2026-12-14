import Image, { type ImageLoaderProps } from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { Container } from "@/components/ui/container";
import { cloudinaryBaseUrl } from "@/lib/storage/cloudinary";
import type { ActivePromotion, DepartmentSummary } from "@/server/catalog";
import type { StoreSettings } from "@/server/store-settings";
import { HeroCarousel, SlideActions, type Slide } from "./hero-carousel";

/**
 * Homepage banner: a single, full-bleed campaign composition (photo behind,
 * headline and call-to-action over it) rather than a text panel sitting
 * beside a separate image box. One slide for the main banner (Admin →
 * Website → Homepage banner, or real product photos until one is set), plus
 * one per promotion placed on the homepage banner.
 *
 * A promotion placed as a "strip" shows as a smaller secondary campaign
 * directly below the main banner, full width — never beside it, so it never
 * competes with the primary shopping campaign for the same row. Repairs are
 * covered further down the page (see RepairsPromo), not here.
 */
export function Hero({
  settings,
  summaries,
  promotions,
  laptopShowcase = [],
}: {
  settings: StoreSettings;
  summaries: DepartmentSummary[];
  promotions: ActivePromotion[];
  /** Up to 3 real laptop products for the banner's right-side photo group. */
  laptopShowcase?: { image: { baseUrl?: string; publicId?: string; alt?: string } | null; name: string }[];
}) {
  const { hero } = settings;
  const base = cloudinaryBaseUrl();
  const products = ["laptops", "smartphones", "tvs", "monitors", "sound-bars", "accessories"]
    .map((slug) => summaries.find((s) => s.slug === slug)?.highlight)
    .filter((p): p is NonNullable<typeof p> => !!p?.image)
    .slice(0, 1);
  const fallbackProduct = products[0];

  const slides: Slide[] = [
    {
      id: "main",
      content: hero.imagePublicId && base ? (
        <SlideFrame
          title={hero.title}
          text={hero.text}
          actions={<SlideActions primary={hero.primary} secondary={hero.secondary} light />}
          media={<BannerImage base={base} publicId={hero.imagePublicId} alt={hero.imageAlt} priority />}
          heading
        />
      ) : (
        <LightBanner hero={hero} showcase={laptopShowcase.length ? laptopShowcase : fallbackProduct ? [fallbackProduct] : []} />
      ),
    },
    ...promotions
      .filter((p) => p.placement === "hero" && p.image)
      .map((p) => ({
        id: p.id,
        content: (
          <SlideFrame
            title={p.title}
            text={p.message}
            actions={p.linkUrl && p.linkLabel ? <SlideActions primary={{ href: p.linkUrl, label: p.linkLabel }} light /> : null}
            media={<BannerImage base={p.image!.baseUrl} publicId={p.image!.publicId} alt={p.image!.alt} />}
          />
        ),
      })),
  ];

  const strip = promotions.find((p) => p.placement === "strip");

  return (
    <section aria-label="Featured" className="pt-4 sm:pt-6">
      <Container className="flex flex-col gap-4">
        <HeroCarousel slides={slides} />
        {strip ? <PromoStrip promo={strip} /> : null}
      </Container>
    </section>
  );
}

/**
 * The approved mockup's main banner: a light blue-grey panel, a red/navy
 * diagonal accent, bold heading and a red "Shop Laptops" button on the
 * left, with up to 3 real laptop product photos on the right. Used when
 * no banner photo has been set in Admin → Website (hero.imagePublicId);
 * once one is set, that photo-behind-scrim banner (SlideFrame) is used
 * instead, so this never overrides what the shop owner configured.
 */
function LightBanner({
  hero,
  showcase,
}: {
  hero: StoreSettings["hero"];
  showcase: { image: { baseUrl?: string; publicId?: string; alt?: string } | null; name: string }[];
}) {
  return (
    // Colours below are hardcoded, not theme tokens: this banner is the mockup's
    // fixed light panel and must look the same in dark mode too (several of the
    // themed tokens it would otherwise use — brand-blue-soft, brand-navy as text,
    // ink-muted, surface — swap to dark-mode values that collide with each other
    // here, e.g. the panel background and heading text both becoming near-black).
    <div className="relative isolate flex min-h-[20rem] items-center overflow-hidden rounded-lg bg-[#e6edfa] sm:min-h-[22rem] lg:min-h-[24rem]">
      {/* Diagonal red/navy accent, decorative only. */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 hidden w-2/5 bg-[#0a1f4d] sm:block"
        style={{ clipPath: "polygon(38% 0, 100% 0, 100% 100%, 8% 100%)" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 hidden w-2/5 bg-[#bd0908] sm:block"
        style={{ clipPath: "polygon(46% 0, 54% 0, 24% 100%, 16% 100%)" }}
      />

      <div className="relative px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.1em] text-[#bd0908] uppercase">
          <span className="h-0.5 w-5 bg-[#bd0908]" aria-hidden="true" />
          Power. Productivity. Value.
        </p>
        <h1 className="font-wider mt-3 max-w-md text-[2rem] leading-[1.08] font-extrabold text-balance text-[#0a1f4d] sm:text-[2.6rem] lg:text-[2.9rem]">
          {hero.title}
        </h1>
        {hero.text ? <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#4b5160] sm:text-base">{hero.text}</p> : null}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          {hero.primary ? (
            <Link
              prefetch
              href={hero.primary.href}
              className="inline-flex h-12 items-center gap-1.5 rounded-md bg-brand-red-solid px-6 font-semibold text-white hover:bg-[#0a1f4d]"
            >
              {hero.primary.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
          {hero.secondary ? (
            <Link prefetch href={hero.secondary.href} className="text-sm font-semibold text-[#0a1f4d] hover:underline">
              {hero.secondary.label}
            </Link>
          ) : null}
        </div>
      </div>

      {showcase.length ? (
        <div className="relative z-10 ml-auto hidden h-full shrink-0 items-center gap-0 pr-10 sm:flex lg:pr-16">
          {showcase.slice(0, 3).map((p, i) => (
            <span
              key={i}
              className={`relative block aspect-[4/3] w-32 overflow-hidden rounded-md bg-white shadow-lift lg:w-44 ${i === 0 ? "" : "-ml-6 lg:-ml-8"}`}
              style={{ zIndex: 3 - i, transform: `translateY(${i === 1 ? "-0.75rem" : "0.5rem"}) scale(${i === 1 ? 1.08 : 0.94})` }}
            >
              {p.image?.publicId ? (
                <ProductImage baseUrl={p.image.baseUrl} publicId={p.image.publicId} alt={p.image.alt ?? p.name} sizes="12rem" className="p-3 mix-blend-multiply" />
              ) : null}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SlideFrame({
  title,
  text,
  actions,
  media,
  heading = false,
}: {
  title: string;
  text: string | null;
  actions: React.ReactNode;
  media: React.ReactNode;
  heading?: boolean;
}) {
  const Title = heading ? "h1" : "h2";
  return (
    <div className="relative isolate flex min-h-[26rem] items-center overflow-hidden rounded-lg bg-ink-fixed sm:min-h-[30rem]">
      {media ? <div className="absolute inset-0">{media}</div> : null}
      {/* A single left-to-right scrim keeps the headline readable over any photo without boxing it off as a separate panel. */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink-fixed/85 via-ink-fixed/45 to-transparent sm:from-ink-fixed/80 sm:via-ink-fixed/25" />
      <div className="relative px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
        <Title className="font-wider max-w-xl text-[2.1rem] leading-[1.05] font-extrabold text-balance text-white sm:text-5xl lg:text-[3.2rem]">{title}</Title>
        {text ? <p className="mt-4 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">{text}</p> : null}
        {actions}
      </div>
    </div>
  );
}

function BannerImage({ base, publicId, alt, priority = false }: { base: string; publicId: string; alt: string; priority?: boolean }) {
  return (
    <Image
      loader={({ width, quality }: ImageLoaderProps) => `${base}/f_auto,q_${quality ?? "auto"},c_fill,g_auto,w_${width},ar_16:7/${publicId}`}
      src={publicId}
      alt={alt}
      fill
      priority={priority}
      sizes="100vw"
      className="object-cover"
    />
  );
}

/** A secondary campaign, full width, directly under the main banner — never beside it. */
function PromoStrip({ promo }: { promo: ActivePromotion }) {
  const inner = (
    <>
      {promo.image ? (
        <span className="relative block aspect-[16/9] overflow-hidden sm:aspect-[21/9]">
          <ProductImage baseUrl={promo.image.baseUrl} publicId={promo.image.publicId} alt={promo.image.alt} sizes="100vw" className="!object-cover" />
        </span>
      ) : null}
      <span className="flex flex-1 flex-col justify-center p-6 sm:p-8">
        <span className="text-xs font-bold tracking-[0.12em] text-brand-red uppercase">{promo.discount ?? "Offer"}</span>
        <span className="mt-2 font-wider text-xl leading-tight font-extrabold text-ink sm:text-2xl">{promo.title}</span>
        {promo.message ? <span className="mt-2 text-ink-muted">{promo.message}</span> : null}
        {promo.linkLabel ? (
          <span className="mt-3 inline-flex items-center gap-1.5 font-semibold text-ink">
            {promo.linkLabel} <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </span>
    </>
  );
  const cls = "grid overflow-hidden rounded-lg bg-mist sm:grid-cols-[1.3fr_1fr]";
  return promo.linkUrl ? (
    <Link href={promo.linkUrl} className={`${cls} hover:bg-fog`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
