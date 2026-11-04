/**
 * Shop structure used for navigation and collection pages.
 *
 * In Stage 3 categories move into the database so the admin can manage them;
 * the slugs here become the initial rows, so existing URLs keep working.
 */
export type CategoryDef = {
  slug: string;
  name: string;
  /** Short line shown on category tiles. */
  blurb: string;
};

export const categories: CategoryDef[] = [
  {
    slug: "business-laptops",
    name: "Business laptops",
    blurb: "Reliable machines for office work, study and travel",
  },
  {
    slug: "gaming-laptops",
    name: "Gaming laptops",
    blurb: "Dedicated graphics and fast displays",
  },
  {
    slug: "desktops",
    name: "Desktop computers",
    blurb: "Towers and all-in-ones for home and office",
  },
  {
    slug: "accessories",
    name: "Accessories",
    blurb: "Chargers, bags, mice, keyboards and more",
  },
];

export type BrandDef = {
  slug: string;
  name: string;
};

export const brands: BrandDef[] = [
  { slug: "dell", name: "Dell" },
  { slug: "hp", name: "HP" },
  { slug: "lenovo", name: "Lenovo" },
];

export function findCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}

export function findBrand(slug: string) {
  return brands.find((b) => b.slug === slug);
}
