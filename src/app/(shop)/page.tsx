import { CategoryChips } from "@/components/home/category-chips";
import { DepartmentTiles } from "@/components/home/department-tiles";
import { Hero } from "@/components/home/hero";
import { ProductSection } from "@/components/home/product-section";
import { TrustStrip } from "@/components/home/trust-strip";
import { getActivePromotions, getDepartmentMedia, getDepartmentSummaries, getHomepageRows } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

/** Focused storefront homepage: campaign, category shortcuts, reassurance, products, then categories. */
export default async function HomePage() {
  const [settings, rows, summaries, promotions, media] = await Promise.all([
    getStoreSettings(),
    getHomepageRows(),
    getDepartmentSummaries(),
    getActivePromotions(),
    getDepartmentMedia(),
  ]);
  const featured = rows.picked.length ? rows.picked : rows.latest;

  return (
    <>
      <CategoryChips summaries={summaries} />
      <Hero settings={settings} summaries={summaries} promotions={promotions} />
      <TrustStrip />
      <ProductSection
        id="featured-heading"
        title="Featured laptops"
        description="Clear specifications, condition and warranty on every listed machine."
        products={featured}
        link={{ href: "/laptops", label: "Shop all laptops" }}
      />
      <DepartmentTiles summaries={summaries} media={media} />
    </>
  );
}
