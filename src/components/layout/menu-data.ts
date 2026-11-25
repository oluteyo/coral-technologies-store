import { departmentHref, departments, type DepartmentSlug } from "@/config/departments";
import { formatKes } from "@/lib/catalog/format";
import type { CategoryKind } from "@/lib/catalog/kinds";
import type { ImageRef } from "@/lib/storage/cloudinary";
import type { DepartmentSummary } from "@/server/catalog";

/** Everything the header menus need for one department (plain data, safe to send to the browser). */
export type MenuDepartment = {
  slug: DepartmentSlug;
  name: string;
  short: string;
  href: string;
  blurb: string;
  noun: string;
  kind: CategoryKind;
  count: number;
  subs: { name: string; href: string }[];
  brands: { name: string; href: string }[];
  highlight: { name: string; href: string; price: string; image: ImageRef | null } | null;
  /** The department photo from Admin → Website, if one was uploaded. */
  photo: ImageRef | null;
};

/**
 * Builds the menus from the department list plus real counts. Brands: the
 * department's main brands, then any other brand that has products listed.
 */
export function buildMenu(summaries: DepartmentSummary[], media: Record<string, ImageRef> = {}): MenuDepartment[] {
  return departments.map((d) => {
    const s = summaries.find((x) => x.slug === d.slug);
    const extra = (s?.brands ?? []).filter((b) => !d.brands.some((x) => x.match === b.match));
    const brands = [...d.brands, ...extra].slice(0, 10).map((b) => ({
      name: b.name,
      href: `${departmentHref(d.slug)}?brand=${encodeURIComponent(b.match)}`,
    }));
    return {
      slug: d.slug,
      name: d.name,
      short: d.short,
      href: departmentHref(d.slug),
      blurb: d.blurb,
      noun: d.noun,
      kind: d.kinds[0],
      count: s?.count ?? 0,
      photo: media[d.slug] ?? null,
      subs: d.subcategories.map((sub) => ({ name: sub.name, href: departmentHref(d.slug, sub.slug) })),
      brands,
      highlight: s?.highlight
        ? {
            name: s.highlight.name,
            href: `/product/${s.highlight.slug}`,
            price: formatKes(s.highlight.priceKes),
            image: s.highlight.image,
          }
        : null,
    };
  });
}
