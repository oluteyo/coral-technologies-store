import { ProductRail } from "@/components/catalog/product-card";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ProductCardData } from "@/server/catalog";

/** A homepage collection: heading plus a sideways-scrolling row. Renders nothing when empty. */
export function ProductSection({
  id,
  title,
  description,
  link,
  products,
  tone = "plain",
}: {
  id: string;
  title: string;
  description?: string;
  link?: { href: string; label: string };
  products: ProductCardData[];
  tone?: "plain" | "paper";
}) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id} className={tone === "paper" ? "mt-10 bg-mist/70 py-10 sm:mt-14 sm:py-14" : "pt-10 sm:pt-14"}>
      <Container>
        <SectionHeading id={id} title={title} description={description} link={link} />
        <div className="mt-6">
          <ProductRail products={products} label={title} />
        </div>
      </Container>
    </section>
  );
}
