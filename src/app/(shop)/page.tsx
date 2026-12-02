import { CategoryChips } from "@/components/home/category-chips";
import { CustomerReviews } from "@/components/home/customer-reviews";
import { DepartmentTiles } from "@/components/home/department-tiles";
import { Hero } from "@/components/home/hero";
import { ProductSection } from "@/components/home/product-section";
import { TrustStrip } from "@/components/home/trust-strip";
import { getActivePromotions, getDepartmentMedia, getDepartmentSummaries, getHomepageRows } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

/** Focused storefront homepage: campaign, shortcuts, reassurance, products, reviews, categories. */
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
      <Hero settings={settings} summaries={summaries} promotions={promotions} />
      <CategoryChips summaries={summaries} />
      <TrustStrip />
      <ProductSection
        id="featured-heading"
        title="Featured tech"
        description="Clear specifications, condition and warranty on every listed device."
        products={featured}
        link={{ href: "/shop", label: "Shop all products" }}
      />
      <CustomerReviews />
      <DepartmentTiles summaries={summaries} media={media} />
    </>
  );
}
