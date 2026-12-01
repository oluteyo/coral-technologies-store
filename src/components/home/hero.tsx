import Image, { type ImageLoaderProps } from "next/image";
import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { Container } from "@/components/ui/container";
import { repairQuotePromise } from "@/config/services";
import { cloudinaryBaseUrl } from "@/lib/storage/cloudinary";
import type { ActivePromotion, DepartmentSummary } from "@/server/catalog";
import type { StoreSettings } from "@/server/store-settings";
import { HeroCarousel, SlideActions, type Slide } from "./hero-carousel";

/**
 * Homepage banner and a side card.
 *
 * Slides: the main banner (Admin → Website → Homepage banner) and any
 * promotion set to "Homepage banner" that has a photo. The main banner shows
 * the photo chosen in admin; until one is uploaded it shows photos of real
 * products from the shop, or just its text.
 *
 * Side card (large screens): the first seasonal promotion, or the repairs
 * service when no promotion is running.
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
    .slice(0, 3);

  const slides: Slide[] = [
    {
      id: "main",
      content: (
        <SlideFrame
          title={hero.title}
          text={hero.text}
          actions={<SlideActions primary={hero.primary} secondary={hero.secondary} light />}
          panel="bg-brand-blue-solid"
          media={
            hero.imagePublicId && base ? (
              <BannerImage base={base} publicId={hero.imagePublicId} alt={hero.imageAlt} priority />
            ) : products.length ? (
              <ProductCollage products={products} />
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
            panel="bg-ink-fixed"
            actions={p.linkUrl && p.linkLabel ? <SlideActions primary={{ href: p.linkUrl, label: p.linkLabel }} light /> : null}
            media={<BannerImage base={p.image!.baseUrl} publicId={p.image!.publicId} alt={p.image!.alt} />}
          />
        ),
      })),
  ];

  const side = promotions.find((p) => p.placement === "strip");

  return (
    <section aria-label="Featured" className="pt-4 sm:pt-6">
      <Container className="grid gap-4 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        <HeroCarousel slides={slides} />
        <div className="hidden lg:block">{side ? <PromoCard promo={side} /> : <RepairsCard />}</div>
      </Container>
    </section>
  );
}

function SlideFrame({
  title,
  text,
  actions,
  media,
  panel,
  heading = false,
}: {
  title: string;
  text: string | null;
  actions: React.ReactNode;
  media: React.ReactNode;
  panel: string;
  heading?: boolean;
}) {
  const Title = heading ? "h1" : "h2";
  return (
    <div className={`grid min-h-[24rem] text-white ${media ? "md:grid-cols-[1.05fr_1fr]" : ""} ${panel}`}>
      <div className={`flex flex-col justify-center px-6 py-9 sm:px-10 ${media ? "" : "lg:px-14"}`}>
        <Title className="font-wider text-[2.1rem] leading-[1.05] font-extrabold text-balance sm:text-5xl lg:text-[3.2rem]">{title}</Title>
        {text ? <p className="mt-4 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">{text}</p> : null}
        {actions}
      </div>
      {media ? <div className="relative min-h-56 bg-mist md:min-h-0">{media}</div> : null}
    </div>
  );
}

function BannerImage({ base, publicId, alt, priority = false }: { base: string; publicId: string; alt: string; priority?: boolean }) {
  return (
    <Image
      loader={({ width, quality }: ImageLoaderProps) => `${base}/f_auto,q_${quality ?? "auto"},c_fill,g_auto,w_${width},ar_4:3/${publicId}`}
      src={publicId}
      alt={alt}
      fill
      priority={priority}
      sizes="(min-width: 1024px) 35vw, 100vw"
      className="object-cover"
    />
  );
}

type Highlight = NonNullable<DepartmentSummary["highlight"]>;

/** Up to three real product photos, side by side on a light background. */
function ProductCollage({ products }: { products: Highlight[] }) {
  return (
    <div className={`absolute inset-0 grid gap-3 p-5 ${products.length > 1 ? "grid-cols-2" : ""}`}>
      {products.map((p, i) => (
        <Link
          key={p.id}
          href={`/product/${p.slug}`}
          className={`group relative overflow-hidden rounded-lg bg-white ${i === 0 && products.length === 3 ? "row-span-2" : ""}`}
        >
          <ProductImage
            baseUrl={p.image?.baseUrl}
            publicId={p.image?.publicId}
            alt={p.image?.alt ?? p.name}
            sizes="(min-width: 1024px) 18vw, 45vw"
            priority={i === 0}
            kind={p.category.kind}
            className="p-4 transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
      ))}
    </div>
  );
}

function PromoCard({ promo }: { promo: ActivePromotion }) {
  const inner = (
    <>
      {promo.image ? (
        <span className="relative block aspect-[4/3] overflow-hidden">
          <ProductImage baseUrl={promo.image.baseUrl} publicId={promo.image.publicId} alt={promo.image.alt} sizes="400px" className="!object-cover" />
        </span>
      ) : null}
      <span className="flex flex-1 flex-col p-6">
        <span className="text-xs font-bold tracking-[0.12em] text-brand-red uppercase">{promo.discount ?? "Offer"}</span>
        <span className="mt-2 font-wider text-2xl leading-tight font-extrabold text-ink">{promo.title}</span>
        {promo.message ? <span className="mt-2 text-ink-muted">{promo.message}</span> : null}
        {promo.linkLabel ? (
          <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-semibold text-ink">
            {promo.linkLabel} <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </span>
    </>
  );
  const cls = "flex h-full flex-col overflow-hidden rounded-lg bg-mist";
  return promo.linkUrl ? (
    <Link href={promo.linkUrl} className={`${cls} hover:bg-fog`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

function RepairsCard() {
  return (
    <Link href="/repairs" className="flex h-full flex-col rounded-lg bg-mist p-7 hover:bg-fog">
      <span className="flex size-12 items-center justify-center rounded-full bg-white text-brand-blue">
        <Wrench className="size-6" aria-hidden="true" />
      </span>
      <span className="mt-6 text-xs font-bold tracking-[0.12em] text-ink-subtle uppercase">Repairs and upgrades</span>
      <span className="mt-2 font-wider text-2xl leading-tight font-extrabold text-ink">Laptop giving you trouble?</span>
      <span className="mt-2 text-ink-muted">Screens, keyboards, batteries, RAM and SSD upgrades, Windows and software. {repairQuotePromise}</span>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-6 font-semibold text-ink">
        See repair services <ArrowRight className="size-4" aria-hidden="true" />
      </span>
    </Link>
  );
}

