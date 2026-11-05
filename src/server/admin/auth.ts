import "server-only";

import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";
import { can, isRole, type Permission, type Role } from "@/lib/auth/permissions";

/**
 * The admin "data access layer": the one place that decides who is signed
 * in and what they may do. Pages and server actions call these helpers;
 * nothing else reads the session.
 */
export type AdminUser = { id: string; name: string; email: string; role: Role };

export async function getAdminUser(): Promise<AdminUser | null> {
  // Wait for a real request before touching the database. Without this, the
  // session lookup can start during Next.js's quick prerender pass and be cut
  // off when that pass ends (logged as "fetch() rejects when the prerender is
  // complete"). In a server action, connection() returns straight away.
  await connection();
  const session = await getAuth()
    .api.getSession({ headers: await headers() })
    .catch(() => null);
  const user = session?.user;
  if (!user || user.banned || !isRole(user.role)) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** For pages: signed-out visitors go to the login page. */
export async function requireAdmin(permission?: Permission): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  if (permission && !can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export class NotAllowedError extends Error {
  constructor() {
    super("not_allowed");
  }
}

/**
 * For server actions. Actions can be called directly by anyone who knows
 * their address, so each one must check here before doing anything.
 */
export async function authorize(permission: Permission): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user || !can(user.role, permission)) throw new NotAllowedError();
  return user;
}
