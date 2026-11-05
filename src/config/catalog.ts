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
  /** Used in the web address: /brand/<slug>. */
  slug: string;
  /** Shown to customers. */
  name: string;
  /** The product "Brand" value it matches, in lower case (e.g. "microsoft"). */
  match: string;
};

/**
 * Major laptop brands shown to customers even before any are listed, so
 * shoppers can ask for one. A brand with no products shows a "we can find
 * one for you" WhatsApp prompt instead of an empty grid. Any other brand you
 * list in Admin → Products gets its own page automatically.
 */
export const majorBrands: BrandDef[] = [
  { slug: "dell", name: "Dell", match: "dell" },
  { slug: "hp", name: "HP", match: "hp" },
  { slug: "lenovo", name: "Lenovo", match: "lenovo" },
  { slug: "apple", name: "Apple", match: "apple" },
  { slug: "asus", name: "Asus", match: "asus" },
  { slug: "acer", name: "Acer", match: "acer" },
  { slug: "microsoft", name: "Microsoft Surface", match: "microsoft" },
  { slug: "msi", name: "MSI", match: "msi" },
  { slug: "samsung", name: "Samsung", match: "samsung" },
  { slug: "toshiba", name: "Toshiba", match: "toshiba" },
  { slug: "huawei", name: "Huawei", match: "huawei" },
];

/** "an Apple", "an HP", "an MSI", but "a Dell", "a Huawei". */
export function withArticle(brand: string): string {
  return `${/^([aeiou]|hp\b|msi\b)/i.test(brand) ? "an" : "a"} ${brand}`;
}

/** Turns a product's brand into a web-address slug, e.g. "Dynabook" → "dynabook". */
export function brandSlug(brand: string): string {
  return brand.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function findCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}
