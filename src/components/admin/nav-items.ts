import type { Permission } from "@/lib/auth/permissions";

/**
 * Admin menu entries and the permission each needs. Kept in a plain module
 * (not a client component) so the server can filter it by role.
 */
export type NavIcon = "overview" | "orders" | "products" | "inventory" | "categories" | "website" | "staff";
export type NavItem = { href: string; label: string; icon: NavIcon; permission: Permission };

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "overview", permission: "orders:read" },
  { href: "/admin/orders", label: "Orders", icon: "orders", permission: "orders:read" },
  { href: "/admin/products", label: "Products", icon: "products", permission: "products:read" },
  { href: "/admin/inventory", label: "Inventory", icon: "inventory", permission: "inventory:read" },
  { href: "/admin/categories", label: "Categories", icon: "categories", permission: "categories:write" },
  { href: "/admin/website", label: "Website", icon: "website", permission: "settings:write" },
  { href: "/admin/staff", label: "Staff", icon: "staff", permission: "staff:manage" },
];
