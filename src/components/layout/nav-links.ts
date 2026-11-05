import { brands } from "@/config/catalog";

export type NavLink = { href: string; label: string };

/** Main shopping navigation, in the order customers scan it. Categories come from the database. */
export function shopNav(categories: { slug: string; name: string }[]): NavLink[] {
  return [
    { href: "/shop", label: "All products" },
    ...brands.map((b) => ({ href: `/brand/${b.slug}`, label: `${b.name} laptops` })),
    ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name })),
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
