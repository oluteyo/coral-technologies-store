import { CatalogueEmpty } from "@/components/catalog/catalogue-empty";
import { Hero } from "@/components/home/hero";
import { RepairsPromo } from "@/components/home/repairs-promo";
import { ReviewsInvite } from "@/components/home/reviews-invite";
import { ShopByCategory } from "@/components/home/shop-by-category";
import { VisitUs } from "@/components/home/visit-us";
import { WhyCoral } from "@/components/home/why-coral";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getStoreSettings } from "@/server/store-settings";

export default async function HomePage() {
  const settings = await getStoreSettings();

  return (
    <>
      <Hero settings={settings} />
      <ShopByCategory />

      {/*
        Featured, latest, best sellers and offers. Stage 3 replaces this block
        with product rows read from the database; each row hides itself when
        it has no products.
      */}
      <section aria-labelledby="products-heading" className="pb-14 sm:pb-20">
        <Container>
          <SectionHeading
            id="products-heading"
            title="Featured laptops and offers"
            description="New arrivals, best sellers and price drops will appear here as stock is listed."
          />
          <div className="mt-8">
            <CatalogueEmpty whatsappNumber={settings.whatsappNumber} />
          </div>
        </Container>
      </section>

      <RepairsPromo whatsappNumber={settings.whatsappNumber} />
      <WhyCoral />
      <ReviewsInvite whatsappNumber={settings.whatsappNumber} />
      <VisitUs settings={settings} />
    </>
  );
}
