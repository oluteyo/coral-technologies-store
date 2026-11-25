import { BrandShowcase } from "@/components/home/brand-showcase";
import { Collections } from "@/components/home/collections";
import { DepartmentTiles } from "@/components/home/department-tiles";
import { Hero } from "@/components/home/hero";
import { ProductSection } from "@/components/home/product-section";
import { RepairsPromo } from "@/components/home/repairs-promo";
import { SeasonalPromotions } from "@/components/home/seasonal-promotions";
import { VisitUs } from "@/components/home/visit-us";
import { WhyCoral } from "@/components/home/why-coral";
import { getActivePromotions, getDepartmentMedia, getDepartmentSummaries, getHomepageRows } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

/**
 * Homepage, top to bottom: banner and side card, categories, deals, picks,
 * laptop collections, latest arrivals, smartphone collections, popular
 * (confirmed sales only), accessories, seasonal promotions, the Coral
 * promise, brands, repairs and the shop's address. Anything without real
 * data behind it (no deals, no sales yet, no promotions) is left out.
 */
export default async function HomePage() {
  const [settings, rows, summaries, promotions, media] = await Promise.all([
    getStoreSettings(),
    getHomepageRows(),
    getDepartmentSummaries(),
    getActivePromotions(),
    getDepartmentMedia(),
  ]);
  const strips = promotions.filter((p) => p.placement === "strip");

  return (
    <>
      <Hero settings={settings} summaries={summaries} promotions={promotions} />
      <DepartmentTiles summaries={summaries} media={media} />
      <ProductSection id="deals-heading" title="Featured deals" description="Genuine price drops, with the earlier price shown." products={rows.deals} link={{ href: "/deals", label: "All deals" }} />
      <ProductSection id="picked-heading" title="Picked by our team" products={rows.picked} link={{ href: "/shop", label: "Shop all" }} tone="paper" />
      <Collections slug="laptops" title="Laptop collections" summaries={summaries} />
      <ProductSection id="latest-heading" title="Latest arrivals" products={rows.latest} link={{ href: "/shop?sort=newest", label: "See all" }} />
      <Collections slug="smartphones" title="Smartphone collections" summaries={summaries} />
      <ProductSection id="popular-heading" title="Popular right now" description="Most ordered in the last 90 days." products={rows.popular} />
      <ProductSection id="accessories-heading" title="Accessories you may need" products={rows.accessories} link={{ href: "/accessories", label: "All accessories" }} />
      {/* The first seasonal promotion sits beside the banner on large screens. */}
      <SeasonalPromotions promotions={strips} />
      <WhyCoral />
      <BrandShowcase summaries={summaries} />
      <RepairsPromo whatsappNumber={settings.whatsappNumber} />
      <VisitUs settings={settings} />
    </>
  );
}
