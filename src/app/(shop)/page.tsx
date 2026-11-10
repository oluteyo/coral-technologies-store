import { BrandShowcase } from "@/components/home/brand-showcase";
import { DepartmentTiles } from "@/components/home/department-tiles";
import { EditorialPromos } from "@/components/home/editorial-promos";
import { Hero } from "@/components/home/hero";
import { ProductSection } from "@/components/home/product-section";
import { PromotionBanners } from "@/components/home/promotion-banners";
import { RepairsPromo } from "@/components/home/repairs-promo";
import { ReviewsInvite } from "@/components/home/reviews-invite";
import { VisitUs } from "@/components/home/visit-us";
import { WhyCoral } from "@/components/home/why-coral";
import { getActivePromotions, getDepartmentSummaries, getHomepageRows } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

/**
 * Homepage, top to bottom: hero, the eight departments, campaigns, picked
 * products, best sellers (real sales only), latest arrivals, brands, why
 * Coral, reviews (genuine only), services and the shop's address.
 * Product rows with nothing to show are left out.
 */
export default async function HomePage() {
  const [settings, rows, summaries, promotions] = await Promise.all([
    getStoreSettings(),
    getHomepageRows(),
    getDepartmentSummaries(),
    getActivePromotions(),
  ]);

  return (
    <>
      <Hero settings={settings} summaries={summaries} />
      <PromotionBanners promotions={promotions} />
      <DepartmentTiles summaries={summaries} />
      <EditorialPromos summaries={summaries} />
      <ProductSection
        id="picked-heading"
        title="Picked for you"
        description="Chosen by our team from what's in stock now."
        products={rows.picked}
        link={{ href: "/shop", label: "See all products" }}
        tone="paper"
      />
      <ProductSection
        id="popular-heading"
        title="Popular right now"
        description="Most ordered in the last 90 days, from confirmed orders."
        products={rows.popular}
      />
      <ProductSection
        id="latest-heading"
        title="Latest arrivals"
        description="The newest listings in the shop."
        products={rows.latest}
        link={{ href: "/shop?sort=newest", label: "See all new stock" }}
      />
      <BrandShowcase summaries={summaries} />
      <WhyCoral />
      <ReviewsInvite whatsappNumber={settings.whatsappNumber} />
      <RepairsPromo whatsappNumber={settings.whatsappNumber} />
      <VisitUs settings={settings} />
    </>
  );
}
