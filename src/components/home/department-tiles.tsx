import Link from "next/link";
import { kindIcons } from "@/components/catalog/kind-icons";
import { ProductImage } from "@/components/catalog/product-image";
import { departmentHref, departments } from "@/config/departments";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ImageRef } from "@/lib/storage/cloudinary";
import type { DepartmentSummary } from "@/server/catalog";

/**
 * "Shop by category": the eight departments as photo tiles. The photo is the
 * one uploaded for the category in Admin → Website, else a photo of a real
 * product from it. Four across on large screens; a sideways row on phones.
 */
export function DepartmentTiles({ summaries, media }: { summaries: DepartmentSummary[]; media: Record<string, ImageRef> }) {
  const listedDepartments = departments.filter((department) => summaries.find((summary) => summary.slug === department.slug)?.count);
  if (listedDepartments.length === 0) return null;

  return (
    <section aria-labelledby="departments-heading" className="pt-12 sm:pt-16">
      <Container>
        <SectionHeading id="departments-heading" title="Shop by category" link={{ href: "/shop", label: "All products" }} />
        <ul className="rail -mx-4 mt-5 auto-cols-[40%] gap-3 px-4 xs:auto-cols-[31%] sm:mx-0 sm:grid-flow-row sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0">
          {listedDepartments.map((d) => {
            const s = summaries.find((x) => x.slug === d.slug);
            const photo = media[d.slug];
            const product = s?.image;
            const Icon = kindIcons[d.kinds[0]];
            return (
              <li key={d.slug}>
                <Link prefetch href={departmentHref(d.slug)} className="group block">
                  <span className="relative block aspect-[5/4] overflow-hidden rounded-2xl border border-line bg-tile transition-colors group-hover:bg-tile-hover">
                    {photo ? (
                      <ProductImage baseUrl={photo.baseUrl} publicId={photo.publicId} alt="" sizes="(min-width: 640px) 25vw, 40vw" className="!object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                    ) : product ? (
                      <ProductImage
                        baseUrl={product.baseUrl}
                        publicId={product.publicId}
                        alt=""
                        sizes="(min-width: 640px) 25vw, 40vw"
                        kind={d.kinds[0]}
                        className="p-5 mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.05] sm:p-7"
                      />
                    ) : (
                      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                        <Icon className="size-1/3 text-ink-fixed/35" strokeWidth={1.1} />
                      </span>
                    )}
                  </span>
                  <span className="mt-2.5 flex items-baseline justify-between gap-2">
                    <span className="font-bold text-ink group-hover:underline">{d.name}</span>
                    {s?.count ? <span className="tabular text-xs text-ink-subtle">{s.count}</span> : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
