/**
 * Who may do what in the admin dashboard.
 *
 * Owner           – runs the business: everything, including categories,
 *                   website settings and staff accounts.
 * Product manager – Staff, plus adding and editing products, prices and
 *                   photos. Can't change categories, settings or accounts.
 * Staff           – runs the counter: orders, payments and stock adjustments.
 *
 * Every admin page and server action checks one of these permissions on
 * the server. Hiding a button is only a convenience.
 */
export const ROLES = ["owner", "product_manager", "staff"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "orders:read",
  "orders:update",
  "payments:record",
  "inventory:read",
  "inventory:adjust",
  "products:read",
  "products:write",
  "categories:write",
  "settings:write",
  "staff:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const staffGrants: readonly Permission[] = [
  "orders:read",
  "orders:update",
  "payments:record",
  "inventory:read",
  "inventory:adjust",
  "products:read",
];

const grants: Record<Role, readonly Permission[]> = {
  owner: PERMISSIONS,
  product_manager: [...staffGrants, "products:write"],
  staff: staffGrants,
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: unknown, permission: Permission): boolean {
  return isRole(role) && grants[role].includes(permission);
}

export const roleLabels: Record<Role, { label: string; help: string }> = {
  owner: { label: "Owner", help: "Everything, including categories, website settings and staff accounts" },
  product_manager: { label: "Product manager", help: "Orders, payments and stock, plus products, prices and photos" },
  staff: { label: "Staff", help: "Orders, payments and stock" },
};
