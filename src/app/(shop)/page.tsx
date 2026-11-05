import { CatalogueEmpty } from "@/components/catalog/catalogue-empty";
import { Hero } from "@/components/home/hero";
import { PromotionBanners } from "@/components/home/promotion-banners";
import { ProductRow } from "@/components/home/product-row";
import { RepairsPromo } from "@/components/home/repairs-promo";
import { ReviewsInvite } from "@/components/home/reviews-invite";
import { ShopByCategory } from "@/components/home/shop-by-category";
import { VisitUs } from "@/components/home/visit-us";
import { WhyCoral } from "@/components/home/why-coral";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getActiveCategories, getActivePromotions, getBrands, getHomepageRows } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";

export default async function HomePage() {
  const [settings, rows, categories, promotions, brands] = await Promise.all([
    getStoreSettings(),
    getHomepageRows(),
    getActiveCategories(),
    getActivePromotions(),
    getBrands(),
  ]);
  const hasProducts = rows.featured.length + rows.latest.length + rows.offers.length > 0;

  return (
    <>
      <Hero settings={settings} />
      <PromotionBanners promotions={promotions} />

      <ProductRow
        id="featured-heading"
        title="Featured laptops"
        products={rows.featured}
        link={{ href: "/shop", label: "See all products" }}
      />

      <ShopByCategory categories={categories} brands={brands} />

      <ProductRow
        id="offers-heading"
        title="Special offers"
        description="Reduced prices on selected stock, while it lasts."
        products={rows.offers}
        link={{ href: "/shop?sort=price_asc", label: "Shop by price" }}
        tone="offer"
      />

      <ProductRow
        id="latest-heading"
        title="Latest arrivals"
        products={rows.latest}
        link={{ href: "/shop?sort=newest", label: "See all new stock" }}
      />

      {/*
        "Best sellers" is added once real order data exists (Stage 4+);
        until then it would have to be invented.
      */}

      {!hasProducts ? (
        <section aria-labelledby="products-heading" className="pb-14 sm:pb-20">
          <Container>
            <SectionHeading
              id="products-heading"
              title="Featured laptops and offers"
              description="New arrivals and price drops will appear here as stock is listed."
            />
            <div className="mt-8">
              <CatalogueEmpty whatsappNumber={settings.whatsappNumber} />
            </div>
          </Container>
        </section>
      ) : null}

      <RepairsPromo whatsappNumber={settings.whatsappNumber} />
      <WhyCoral />
      <ReviewsInvite whatsappNumber={settings.whatsappNumber} />
      <VisitUs settings={settings} />
    </>
  );
}
