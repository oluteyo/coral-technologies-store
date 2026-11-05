"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  FolderTree,
  Globe,
  LayoutDashboard,
  Package,
  ReceiptText,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

export type NavItem = { href: string; label: string; icon: keyof typeof icons; permission: Permission };

const icons = {
  overview: LayoutDashboard,
  orders: ReceiptText,
  products: Package,
  inventory: Boxes,
  categories: FolderTree,
  website: Globe,
  staff: Users,
} satisfies Record<string, LucideIcon>;

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "overview", permission: "orders:read" },
  { href: "/admin/orders", label: "Orders", icon: "orders", permission: "orders:read" },
  { href: "/admin/products", label: "Products", icon: "products", permission: "products:read" },
  { href: "/admin/inventory", label: "Inventory", icon: "inventory", permission: "inventory:read" },
  { href: "/admin/categories", label: "Categories", icon: "categories", permission: "products:write" },
  { href: "/admin/website", label: "Website", icon: "website", permission: "settings:write" },
  { href: "/admin/staff", label: "Staff", icon: "staff", permission: "staff:manage" },
];

/** Sidebar links; only those the signed-in role may open are passed in. */
export function AdminNavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const Icon = icons[item.icon];
        const active = item.href === "/admin" ? path === "/admin" : path.startsWith(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                active ? "bg-white text-brand-navy" : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
