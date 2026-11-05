/**
 * Who may do what in the admin dashboard.
 *
 * Owner – runs the business: everything, including prices, products,
 *         website settings and staff accounts.
 * Staff – runs the counter: orders, payments and stock adjustments.
 *
 * Every admin page and server action checks one of these permissions on
 * the server. Hiding a button is only a convenience.
 */
export const ROLES = ["owner", "staff"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "orders:read",
  "orders:update",
  "payments:record",
  "inventory:read",
  "inventory:adjust",
  "products:read",
  "products:write",
  "settings:write",
  "staff:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const grants: Record<Role, readonly Permission[]> = {
  owner: PERMISSIONS,
  staff: ["orders:read", "orders:update", "payments:record", "inventory:read", "inventory:adjust", "products:read"],
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: unknown, permission: Permission): boolean {
  return isRole(role) && grants[role].includes(permission);
}

export const roleLabels: Record<Role, { label: string; help: string }> = {
  owner: { label: "Owner", help: "Everything, including prices, settings and staff accounts" },
  staff: { label: "Staff", help: "Orders, payments and stock" },
};
