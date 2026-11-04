import { ProductCard } from "@/components/catalog/product-card";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ProductCardData } from "@/server/catalog";

/**
 * A homepage row of products. On phones it scrolls sideways; on larger
 * screens it is a four-column grid. Renders nothing when empty.
 */
export function ProductRow({
  id,
  title,
  description,
  link,
  products,
  tone = "default",
}: {
  id: string;
  title: string;
  description?: string;
  link: { href: string; label: string };
  products: ProductCardData[];
  tone?: "default" | "offer";
}) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby={id}
      className={tone === "offer" ? "bg-brand-red-soft py-12 sm:py-16" : "py-12 sm:py-16"}
    >
      <Container>
        <SectionHeading id={id} title={title} description={description} link={link} />
        <ul className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {products.slice(0, 8).map((p, i) => (
            <li
              key={p.id}
              className={`w-[68%] shrink-0 snap-start xs:w-[46%] sm:w-auto ${i >= 4 ? "sm:hidden lg:hidden" : ""} ${i === 3 ? "sm:hidden lg:block" : ""}`}
            >
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
