import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductImage } from "@/components/catalog/product-image";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ActivePromotion } from "@/server/catalog";

/**
 * Seasonal promotions set up in Admin → Website (dates, wording, link,
 * optional photo). Nothing is shown when none are running.
 */
export function SeasonalPromotions({ promotions }: { promotions: ActivePromotion[] }) {
  if (!promotions.length) return null;
  return (
    <section aria-labelledby="promotions-heading" className="pt-12 sm:pt-16">
      <Container>
        <SectionHeading id="promotions-heading" title="Current promotions" />
        <ul className={`mt-5 grid gap-4 ${promotions.length > 1 ? "md:grid-cols-2" : ""} ${promotions.length > 2 ? "lg:grid-cols-3" : ""}`}>
          {promotions.map((p) => {
            const body = (
              <>
                {p.image ? (
                  <span className="relative block aspect-[16/9] overflow-hidden">
                    <ProductImage baseUrl={p.image.baseUrl} publicId={p.image.publicId} alt={p.image.alt} sizes="(min-width: 1024px) 33vw, 100vw" className="!object-cover" />
                  </span>
                ) : null}
                <span className="flex flex-1 flex-col p-6">
                  {p.discount ? (
                    <span className="mb-1.5 inline-flex w-fit items-center rounded-full bg-brand-red/10 px-2.5 py-1 text-xs font-bold tracking-[0.08em] text-brand-red uppercase">
                      {p.discount}
                    </span>
                  ) : null}
                  <span className="font-wider text-xl font-extrabold text-ink">{p.title}</span>
                  {p.message ? <span className="mt-1.5 text-ink-muted">{p.message}</span> : null}
                  {p.linkUrl && p.linkLabel ? (
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-ink">
                      {p.linkLabel} <ArrowRight className="size-4" aria-hidden="true" />
                    </span>
                  ) : null}
                </span>
              </>
            );
            return (
              <li key={p.id}>
                {p.linkUrl ? (
                  <Link href={p.linkUrl} className="flex h-full flex-col overflow-hidden rounded-lg bg-mist hover:bg-fog">
                    {body}
                  </Link>
                ) : (
                  <div className="flex h-full flex-col overflow-hidden rounded-lg bg-mist">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
