import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { createAccessControl } from "better-auth/plugins/access";
import { admin } from "better-auth/plugins/admin";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";
import { getDb, schema } from "@/lib/db";

/**
 * Better Auth, configured for shop staff only.
 *
 * - Email + password sign-in. Public sign-up is OFF: accounts are created
 *   by the owner in the dashboard.
 * - New staff set their own password through a one-time link (48 hours),
 *   so the owner never chooses or sees anyone's password.
 * - Sessions last 12 hours of inactivity at most (shop computers may be
 *   shared), and are revoked when a password is reset.
 * - Login attempts are rate limited in the database, which works across
 *   all of Vercel's server instances.
 */

// Better Auth's own user-management rights: only owners can manage staff.
const ac = createAccessControl(defaultStatements);
const roles = {
  owner: ac.newRole(adminAc.statements),
  product_manager: ac.newRole({ user: [], session: [] }),
  staff: ac.newRole({ user: [], session: [] }),
};

/** One-time "set your password" links waiting to be shown to the owner. */
const pendingLinks = new Map<string, string>();

function baseUrl() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET is missing or too short (32+ characters).");
  }

  const trusted = [baseUrl()];
  if (process.env.VERCEL_URL) trusted.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_BRANCH_URL) trusted.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  if (process.env.NEXT_PUBLIC_SITE_URL) trusted.push(process.env.NEXT_PUBLIC_SITE_URL);

  return betterAuth({
    appName: "Coral Technologies Admin",
    secret,
    baseURL: baseUrl(),
    trustedOrigins: [...new Set(trusted)],
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      usePlural: true,
      schema: {
        users: schema.users,
        sessions: schema.sessions,
        accounts: schema.accounts,
        verifications: schema.verifications,
        rateLimits: schema.rateLimits,
      },
    }),
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: process.env.NODE_ENV === "production",
      cookiePrefix: "coral-admin",
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60 * 48,
      // No email service: the link is shown to the owner to send to the
      // staff member (e.g. on WhatsApp). See createPasswordLink().
      sendResetPassword: async ({ user, token }) => {
        pendingLinks.set(user.id, token);
      },
    },
    // Password-link tokens are stored as SHA-256 hashes, so a copy of the
    // database can't be used to take over an account.
    verification: { storeIdentifier: "hashed" },
    session: {
      expiresIn: 60 * 60 * 12,
      updateAge: 60 * 60,
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        // 10, not 5: staff on the shop Wi-Fi share one network address.
        "/sign-in/email": { window: 60 * 5, max: 10 },
        "/reset-password": { window: 60 * 5, max: 5 },
        "/request-password-reset": { window: 60 * 5, max: 3 },
      },
    },
    plugins: [
      admin({
        ac,
        roles,
        defaultRole: "staff",
        adminRoles: ["owner"],
        bannedUserMessage: "This account has been disabled. Ask the shop owner for access.",
      }),
      nextCookies(), // must be last: lets server actions set the session cookie
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

/** Created on first use, so building the site never needs secrets. */
export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}

/**
 * Creates a one-time link for a staff member to set (or reset) their
 * password, using Better Auth's own reset flow. Returns the path to share.
 */
export async function createPasswordLink(email: string): Promise<string | null> {
  const auth = getAuth();
  const user = await getDb().query.users.findFirst({
    where: (u, { eq }) => eq(u.email, email.toLowerCase()),
    columns: { id: true },
  });
  if (!user) return null;
  pendingLinks.delete(user.id);
  await auth.api.requestPasswordReset({ body: { email: email.toLowerCase(), redirectTo: "/admin/set-password" } });
  const token = pendingLinks.get(user.id);
  pendingLinks.delete(user.id);
  return token ? `/admin/set-password?token=${encodeURIComponent(token)}` : null;
}
