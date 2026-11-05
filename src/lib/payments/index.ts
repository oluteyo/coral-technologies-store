import "server-only";

import type { PaymentProvider } from "./types";

/**
 * Online payments are OFF.
 *
 * They switch on only when all M-Pesa Daraja credentials are configured AND
 * MPESA_ENABLED=true. Until then the shop takes orders through WhatsApp and
 * staff record payments manually (Stage 5); there is no simulated or fake
 * payment anywhere in the app.
 *
 * Turning M-Pesa on later (outline):
 * 1. Get Daraja production credentials (consumer key/secret, shortcode,
 *    passkey) from Safaricom and set them in Vercel (never in code).
 * 2. Implement `MpesaProvider` (./mpesa.ts): OAuth token, STK Push
 *    (`/mpesa/stkpush/v1/processrequest`), and STK query.
 * 3. Add a callback route that accepts only Safaricom's callback, matches it
 *    to `payments.checkout_request_id`, stores `raw_callback`, and is
 *    idempotent (the same callback twice must not double-count).
 * 4. Mark the order paid only after a successful, verified callback or
 *    query, never because a request was sent.
 * 5. Reconcile daily against the M-Pesa statement.
 */
const REQUIRED = [
  "MPESA_CONSUMER_KEY",
  "MPESA_CONSUMER_SECRET",
  "MPESA_SHORTCODE",
  "MPESA_PASSKEY",
  "MPESA_CALLBACK_URL",
] as const;

export function onlinePaymentsEnabled(): boolean {
  return process.env.MPESA_ENABLED === "true" && REQUIRED.every((k) => Boolean(process.env[k]));
}

export function getPaymentProvider(): PaymentProvider | null {
  // No provider is implemented yet, by design. Returning null keeps every
  // payment path closed until a real, tested integration exists.
  return null;
}

export type { PaymentProvider } from "./types";
