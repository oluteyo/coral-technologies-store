import { CategoryChips } from "@/components/home/category-chips";
import { CustomerReviews } from "@/components/home/customer-reviews";
import { DepartmentTiles } from "@/components/home/department-tiles";
import { Hero } from "@/components/home/hero";
import { ProductSection } from "@/components/home/product-section";
import { TrustStrip } from "@/components/home/trust-strip";
import { getActivePromotions, getDepartmentMedia, getDepartmentSummaries, getHomepageRows } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

/** Preview catalogue rails always show a full, browsable assortment. */
export default async function HomePage() {
  const [settings, rows, summaries, promotions, media] = await Promise.all([
    getStoreSettings(), getHomepageRows(), getDepartmentSummaries(), getActivePromotions(), getDepartmentMedia(),
  ]);
  const featured = rows.picked.length >= 10 ? rows.picked.slice(0, 12) : rows.latest.slice(0, 12);
  const arrivals = rows.latest.slice(12, 24).length >= 10 ? rows.latest.slice(12, 24) : rows.latest.slice(0, 12);
  const offers = rows.deals.length >= 10 ? rows.deals.slice(0, 12) : rows.latest.slice(24, 36).length >= 10 ? rows.latest.slice(24, 36) : rows.latest.slice(0, 12);

  return (
    <>
      <Hero settings={settings} summaries={summaries} promotions={promotions} />
      <CategoryChips summaries={summaries} />
      <TrustStrip />
      <ProductSection id="featured-heading" title="Featured tech" description="Clear specifications, condition and warranty on every listed device." products={featured} link={{ href: "/shop", label: "Shop all products" }} />
      <ProductSection id="arrivals-heading" title="Fresh arrivals" description="A full preview rail of recently added sample devices." products={arrivals} link={{ href: "/shop", label: "Browse new arrivals" }} tone="paper" />
      <ProductSection id="offers-heading" title="Great value picks" description="More devices to explore while the real catalogue is being prepared." products={offers} link={{ href: "/shop", label: "See all deals" }} />
      <CustomerReviews />
      <DepartmentTiles summaries={summaries} media={media} />
    </>
  );
}
