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
  whatsappNumber,
  autoPlay,
}: {
  id: string;
  title: string;
  description?: string;
  link?: { href: string; label: string };
  products: ProductCardData[];
  tone?: "plain" | "paper";
  whatsappNumber?: string;
  autoPlay?: boolean;
}) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id} className={tone === "paper" ? "mt-12 bg-mist py-12 sm:mt-16 sm:py-14" : "pt-12 sm:pt-16"}>
      <Container>
        <SectionHeading id={id} title={title} description={description} link={link} />
        <div className="mt-5">
          <ProductRail products={products} label={title} whatsappNumber={whatsappNumber} autoPlay={autoPlay} />
        </div>
      </Container>
    </section>
  );
}
