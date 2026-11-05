"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { refresh } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { ROLES } from "@/lib/auth/permissions";
import { createPasswordLink, getAuth } from "@/lib/auth/server";
import { ActionError, adminAction } from "@/server/admin/action";

/**
 * Staff accounts. Only owners can call these (staff:manage), and Better
 * Auth checks the owner role again on every call, because the session
 * headers are passed through.
 */

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : "";
}

async function ownerCount() {
  const rows = await getDb().select({ id: users.id }).from(users).where(eq(users.role, "owner"));
  return rows.filter(Boolean).length;
}

export async function createStaff(input: unknown) {
  return adminAction(
    "staff:manage",
    z.object({
      name: z.string().trim().min(2, "Enter their name").max(80),
      email: z.email("Enter a valid email").max(254).transform((v) => v.toLowerCase()),
      role: z.enum(ROLES),
    }),
    input,
    async (v) => {
      const existing = await getDb().select({ id: users.id }).from(users).where(eq(users.email, v.email)).limit(1);
      if (existing.length) throw new ActionError("Someone already has an account with that email.");
      await getAuth().api.createUser({
        headers: await headers(),
        body: { name: v.name, email: v.email, role: v.role },
      });
      const path = await createPasswordLink(v.email);
      if (!path) throw new ActionError("Account created, but the password link failed. Use “New password link”.");
      refresh();
      return {
        ok: true,
        message: `Account created for ${v.name}. Send them the link below; it works once, for 48 hours.`,
        data: { link: `${await siteOrigin()}${path}` },
      };
    },
  );
}

export async function newPasswordLink(input: unknown) {
  return adminAction(
    "staff:manage",
    z.object({ userId: z.uuid() }),
    input,
    async ({ userId }) => {
      const [u] = await getDb().select({ email: users.email, name: users.name, banned: users.banned }).from(users).where(eq(users.id, userId));
      if (!u) throw new ActionError("Account not found.");
      if (u.banned) throw new ActionError("Turn the account back on first.");
      const path = await createPasswordLink(u.email);
      if (!path) throw new ActionError("Couldn't create a link. Try again.");
      return {
        ok: true,
        message: `New link for ${u.name}. It works once, for 48 hours. Their current sessions end when they use it.`,
        data: { link: `${await siteOrigin()}${path}` },
      };
    },
  );
}

export async function setStaffRole(input: unknown) {
  return adminAction("staff:manage", z.object({ userId: z.uuid(), role: z.enum(ROLES) }), input, async ({ userId, role }, me) => {
    if (userId === me.id) throw new ActionError("You can't change your own role.");
    if (role !== "owner") {
      const [u] = await getDb().select({ role: users.role }).from(users).where(eq(users.id, userId));
      if (u?.role === "owner" && (await ownerCount()) <= 1) throw new ActionError("The shop must keep at least one owner.");
    }
    await getAuth().api.setRole({ headers: await headers(), body: { userId, role } });
    refresh();
    return { ok: true, message: "Role updated." };
  });
}

/** Turning an account off signs the person out everywhere and blocks sign-in. */
export async function setStaffActive(input: unknown) {
  return adminAction("staff:manage", z.object({ userId: z.uuid(), active: z.boolean() }), input, async ({ userId, active }, me) => {
    if (userId === me.id) throw new ActionError("You can't turn off your own account.");
    const auth = getAuth();
    const h = await headers();
    if (active) {
      await auth.api.unbanUser({ headers: h, body: { userId } });
    } else {
      const [u] = await getDb().select({ role: users.role }).from(users).where(eq(users.id, userId));
      if (u?.role === "owner" && (await ownerCount()) <= 1) throw new ActionError("The shop must keep at least one owner.");
      await auth.api.banUser({ headers: h, body: { userId, banReason: "Turned off by owner" } });
    }
    refresh();
    return { ok: true, message: active ? "Account turned on." : "Account turned off and signed out." };
  });
}
