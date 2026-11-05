import Link from "next/link";
import { Tag } from "lucide-react";
import { Container } from "@/components/ui/container";
import type { ActivePromotion } from "@/server/catalog";

/** Owner-managed homepage banners (Admin → Website). Hidden when none are running. */
export function PromotionBanners({ promotions }: { promotions: ActivePromotion[] }) {
  if (!promotions.length) return null;
  return (
    <section aria-label="Promotions" className="pt-8 sm:pt-10">
      <Container className="grid gap-3">
        {promotions.map((p) => (
          <div key={p.id} className="flex flex-col gap-3 rounded-2xl border border-brand-red/20 bg-brand-red-soft p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Tag className="mt-0.5 size-5 shrink-0 text-brand-red" aria-hidden="true" />
              <div>
                <p className="font-wide font-bold text-brand-navy">{p.title}</p>
                {p.message ? <p className="mt-0.5 text-sm text-ink-muted">{p.message}</p> : null}
              </div>
            </div>
            {p.linkUrl && p.linkLabel ? (
              <Link href={p.linkUrl} className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-brand-red px-4 text-sm font-semibold text-white hover:bg-brand-red/90">
                {p.linkLabel}
              </Link>
            ) : null}
          </div>
        ))}
      </Container>
    </section>
  );
}
