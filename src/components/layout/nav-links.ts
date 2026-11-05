import { categoryHref } from "@/config/catalog";

export type NavLink = { href: string; label: string };

/**
 * Main shopping navigation, in the order customers scan it. Brands with
 * laptops listed are linked directly; every brand is one tap away on
 * /brands. Brands and categories come from the database.
 */
export function shopNav(
  categories: { slug: string; name: string }[],
  brands: { slug: string; name: string; count: number }[],
): NavLink[] {
  return [
    { href: "/shop", label: "All products" },
    ...brands.filter((b) => b.count > 0).map((b) => ({ href: `/brand/${b.slug}`, label: `${b.name} laptops` })),
    { href: "/brands", label: "All brands" },
    ...categories.map((c) => ({ href: categoryHref(c.slug), label: c.name })),
  ];
}

export const companyNav: NavLink[] = [
  { href: "/repairs", label: "Repairs and services" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact us" },
];

export const legalNav: NavLink[] = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms and conditions" },
];
