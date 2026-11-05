import "server-only";

import { createHash, createHmac, randomBytes } from "node:crypto";

/**
 * Order reference: "CT-" + 6 characters from 32 that can't be confused when
 * read aloud or handwritten (no 0/O, no 1/I). 32^6 ≈ 1 billion values.
 * 32 divides 256 evenly, so every character is equally likely.
 */
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateOrderReference(): string {
  const bytes = randomBytes(6);
  return `CT-${Array.from(bytes, (b) => ALPHABET[b % 32]).join("")}`;
}

/**
 * Secret for the customer's private confirmation link. 32 random bytes is
 * impossible to guess. Only its hash is stored in the database.
 */
export function generateAccessToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const ACCESS_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * Hash of the buyer's IP address for rate limiting. Keyed with a server
 * secret, so the stored value can't be turned back into an IP address.
 */
export function hashClientIp(ip: string | null): string | null {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!ip || !secret) return null;
  return createHmac("sha256", secret).update(`order-rate-limit:${ip}`).digest("hex");
}
