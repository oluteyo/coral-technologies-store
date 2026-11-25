import { departmentHref, departments } from "@/config/departments";

export type NavLink = { href: string; label: string };

/** The eight departments, for the footer and other plain link lists. */
export const departmentNav: NavLink[] = [
  { href: "/shop", label: "All products" },
  ...departments.map((d) => ({ href: departmentHref(d.slug), label: d.name })),
];

export const supportNav: NavLink[] = [
  { href: "/contact", label: "Contact us" },
  { href: "/repairs", label: "Repairs" },
  { href: "/warranty", label: "Warranty information" },
  { href: "/order-enquiries", label: "Order enquiries" },
  { href: "/delivery", label: "Delivery and collection" },
];

export const companyNav: NavLink[] = [
  { href: "/about", label: "About Coral Technologies" },
  { href: "/contact#visit", label: "Our store" },
];

export const legalNav: NavLink[] = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms and conditions" },
];
