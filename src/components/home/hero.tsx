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
}: {
  settings: StoreSettings;
  summaries: DepartmentSummary[];
  promotions: ActivePromotion[];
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
      content: (
        <SlideFrame
          title={hero.title}
          text={hero.text}
          actions={<SlideActions primary={hero.primary} secondary={hero.secondary} light />}
          media={
            hero.imagePublicId && base ? (
              <BannerImage base={base} publicId={hero.imagePublicId} alt={hero.imageAlt} priority />
            ) : fallbackProduct ? (
              <ProductImage
                baseUrl={fallbackProduct.image?.baseUrl}
                publicId={fallbackProduct.image?.publicId}
                alt={fallbackProduct.image?.alt ?? fallbackProduct.name}
                sizes="100vw"
                priority
                kind={fallbackProduct.category.kind}
                className="object-contain object-right p-8 sm:p-12"
              />
            ) : null
          }
          heading
        />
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
    <div className="relative isolate flex min-h-[21rem] items-center overflow-hidden rounded-2xl bg-paper sm:min-h-[25rem]">
      {media ? <div className="absolute inset-0">{media}</div> : null}
      {/* A single left-to-right scrim keeps the headline readable over any photo without boxing it off as a separate panel. */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-surface via-surface/92 to-surface/10 sm:from-surface sm:via-surface/78 sm:to-transparent" />
      <div className="relative max-w-xl px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
        <Title className="font-wider max-w-xl text-[2.1rem] leading-[1.02] font-extrabold text-balance text-ink sm:text-5xl lg:text-[3.2rem]">{title}</Title>
        {text ? <p className="mt-4 max-w-md text-base leading-relaxed text-ink-muted sm:text-lg">{text}</p> : null}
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
