import { BrandShowcase } from "@/components/home/brand-showcase";
import { Collections } from "@/components/home/collections";
import { DepartmentTiles } from "@/components/home/department-tiles";
import { FeaturedProducts } from "@/components/home/featured-products";
import { Hero } from "@/components/home/hero";
import { ProductSection } from "@/components/home/product-section";
import { RepairsPromo } from "@/components/home/repairs-promo";
import { SeasonalPromotions } from "@/components/home/seasonal-promotions";
import { VisitUs } from "@/components/home/visit-us";
import { WhyCoral } from "@/components/home/why-coral";
import { getActivePromotions, getDepartmentMedia, getDepartmentSummaries, getHomepageRows } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

/**
 * Homepage. The approved mockup's structure comes first: banner, shop by
 * category, Featured Products (tabs), then the trust strip. Everything
 * else the shop already had - deals, collections, popular, accessories,
 * seasonal promotions, brands, repairs, the shop's address - follows
 * below, so no existing functionality is lost. Anything without real data
 * behind it is left out automatically.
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
  const laptopShowcase = [...rows.picked, ...rows.latest]
    .filter((p) => p.category.kind === "laptop" && p.image)
    .slice(0, 3)
    .map((p) => ({ image: p.image, name: p.name }));

  return (
    <>
      <Hero settings={settings} summaries={summaries} promotions={promotions} laptopShowcase={laptopShowcase} />
      <DepartmentTiles summaries={summaries} media={media} />
      <FeaturedProducts featured={rows.picked} bestSellers={rows.popular} latest={rows.latest} whatsappNumber={settings.whatsappNumber} />
      <WhyCoral />

      <ProductSection id="deals-heading" title="Featured deals" description="Genuine price drops, with the earlier price shown." products={rows.deals} link={{ href: "/deals", label: "All deals" }} whatsappNumber={settings.whatsappNumber} />
      <Collections slug="laptops" title="Laptop collections" summaries={summaries} />
      <Collections slug="smartphones" title="Smartphone collections" summaries={summaries} />
      <ProductSection id="accessories-heading" title="Accessories you may need" products={rows.accessories} link={{ href: "/accessories", label: "All accessories" }} tone="paper" whatsappNumber={settings.whatsappNumber} />
      {/* The first seasonal promotion sits beside the banner on large screens. */}
      <SeasonalPromotions promotions={strips} />
      <BrandShowcase summaries={summaries} />
      <RepairsPromo whatsappNumber={settings.whatsappNumber} />
      <VisitUs settings={settings} />
    </>
  );
}
