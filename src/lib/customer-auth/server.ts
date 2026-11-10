import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb, schema } from "@/lib/db";

/**
 * Better Auth for CUSTOMER accounts, completely separate from staff sign-in
 * (src/lib/auth/server.ts):
 *
 * - its own tables (customer_users, customer_sessions, …), so a customer
 *   can never become staff and no staff account can be used here;
 * - its own address (/api/account-auth) and its own cookie ("coral-shop"),
 *   which the admin never reads;
 * - anyone may register; accounts are optional, guest checkout always works.
 *
 * Passwords are hashed by Better Auth (scrypt). Sign-in and sign-up are rate
 * limited in the database, across all server instances.
 */
function baseUrl() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const CUSTOMER_AUTH_PATH = "/api/account-auth";
export const CUSTOMER_COOKIE_PREFIX = "coral-shop";

function createCustomerAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET is missing or too short (32+ characters).");
  }
  const trusted = [baseUrl()];
  if (process.env.VERCEL_URL) trusted.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_BRANCH_URL) trusted.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  if (process.env.NEXT_PUBLIC_SITE_URL) trusted.push(process.env.NEXT_PUBLIC_SITE_URL);

  return betterAuth({
    appName: "Coral Technologies",
    secret,
    baseURL: baseUrl(),
    basePath: CUSTOMER_AUTH_PATH,
    trustedOrigins: [...new Set(trusted)],
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.customerUsers,
        session: schema.customerSessions,
        account: schema.customerAccounts,
        verification: schema.customerVerifications,
        rateLimit: schema.rateLimits,
      },
    }),
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: process.env.NODE_ENV === "production",
      cookiePrefix: CUSTOMER_COOKIE_PREFIX,
    },
    user: {
      // Set from the profile page (checked as a Kenyan mobile there), never at sign-up.
      additionalFields: { phone: { type: "string", required: false, input: false } },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60 * 5, max: 10 },
        "/sign-up/email": { window: 60 * 15, max: 5 },
        "/change-password": { window: 60 * 5, max: 5 },
      },
    },
    plugins: [nextCookies()],
  });
}

type CustomerAuth = ReturnType<typeof createCustomerAuth>;
let instance: CustomerAuth | undefined;

/** Created on first use, so building the site never needs secrets. */
export function getCustomerAuth(): CustomerAuth {
  instance ??= createCustomerAuth();
  return instance;
}
