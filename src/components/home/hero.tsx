import Image, { type ImageLoaderProps } from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { Container } from "@/components/ui/container";
import { cloudinaryBaseUrl } from "@/lib/storage/cloudinary";
import type { ActivePromotion, DepartmentSummary } from "@/server/catalog";
import type { StoreSettings } from "@/server/store-settings";
import { HeroCarousel, SlideActions, type Slide } from "./hero-carousel";

// Licensed Unsplash photograph used as a temporary full-bleed fallback until
// Coral uploads a campaign photo in Admin → Website.
const FALLBACK_HERO_IMAGE = "https://images.unsplash.com/photo-1717765864655-15a3833e0e73?auto=format&fit=crop&q=85&w=2400";

export function Hero({ settings, summaries, promotions }: { settings: StoreSettings; summaries: DepartmentSummary[]; promotions: ActivePromotion[] }) {
  const { hero } = settings;
  const base = cloudinaryBaseUrl();
  const fallbackProduct = summaries.find((summary) => summary.slug === "laptops")?.highlight;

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
            ) : (
              <FallbackHeroImage fallbackProduct={fallbackProduct} />
            )
          }
          heading
        />
      ),
    },
    ...promotions.filter((p) => p.placement === "hero" && p.image).map((p) => ({
      id: p.id,
      content: <SlideFrame title={p.title} text={p.message} actions={p.linkUrl && p.linkLabel ? <SlideActions primary={{ href: p.linkUrl, label: p.linkLabel }} light /> : null} media={<BannerImage base={p.image!.baseUrl} publicId={p.image!.publicId} alt={p.image!.alt} />} />,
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

function SlideFrame({ title, text, actions, media, heading = false }: { title: string; text: string | null; actions: React.ReactNode; media: React.ReactNode; heading?: boolean }) {
  const Title = heading ? "h1" : "h2";
  return (
    <div className="relative isolate flex min-h-[22rem] items-center overflow-hidden rounded-[1.5rem] bg-paper shadow-lift sm:min-h-[27rem]">
      <div className="absolute inset-0">{media}</div>
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-surface via-surface/88 to-surface/12 sm:via-surface/72 sm:to-transparent" />
      <div className="relative max-w-xl px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
        <Title className="font-serif max-w-xl text-[2.7rem] leading-[0.96] font-bold tracking-[-0.055em] text-balance text-ink sm:text-6xl lg:text-[4.15rem]">{title}</Title>
        {text ? <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted sm:text-lg">{text}</p> : null}
        {actions}
      </div>
    </div>
  );
}

function FallbackHeroImage({ fallbackProduct }: { fallbackProduct?: DepartmentSummary["highlight"] }) {
  if (!fallbackProduct) {
    return <Image src={FALLBACK_HERO_IMAGE} alt="Laptop on a warm desk" fill priority sizes="100vw" className="object-cover object-[72%_center]" />;
  }
  return (
    <>
      <Image src={FALLBACK_HERO_IMAGE} alt="Laptop on a warm desk" fill priority sizes="100vw" className="object-cover object-[72%_center]" />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-paper/35" />
    </>
  );
}

function BannerImage({ base, publicId, alt, priority = false }: { base: string; publicId: string; alt: string; priority?: boolean }) {
  return <Image loader={({ width, quality }: ImageLoaderProps) => `${base}/f_auto,q_${quality ?? "auto"},c_fill,g_auto,w_${width},ar_16:7/${publicId}`} src={publicId} alt={alt} fill priority={priority} sizes="100vw" className="object-cover" />;
}

function PromoStrip({ promo }: { promo: ActivePromotion }) {
  const inner = <>
    {promo.image ? <span className="relative block aspect-[16/9] overflow-hidden sm:aspect-[21/9]"><ProductImage baseUrl={promo.image.baseUrl} publicId={promo.image.publicId} alt={promo.image.alt} sizes="100vw" className="!object-cover" /></span> : null}
    <span className="flex flex-1 flex-col justify-center p-6 sm:p-8">
      <span className="text-xs font-bold tracking-[0.12em] text-brand-red uppercase">{promo.discount ?? "Offer"}</span>
      <span className="mt-2 font-wider text-xl leading-tight font-extrabold text-ink sm:text-2xl">{promo.title}</span>
      {promo.message ? <span className="mt-2 text-ink-muted">{promo.message}</span> : null}
      {promo.linkLabel ? <span className="mt-3 inline-flex items-center gap-1.5 font-semibold text-ink">{promo.linkLabel} <ArrowRight className="size-4" aria-hidden="true" /></span> : null}
    </span>
  </>;
  const cls = "grid overflow-hidden rounded-2xl border border-line/80 bg-mist/80 shadow-card sm:grid-cols-[1.3fr_1fr]";
  return promo.linkUrl ? <Link href={promo.linkUrl} className={`${cls} hover:bg-fog`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}
