/**
 * Builds a wa.me link with a correctly URL-encoded message.
 *
 * Opening this link does NOT mean the customer sent the message, so callers
 * must never treat it as an order confirmation.
 */
export function buildWhatsAppUrl(phoneDigits: string, message?: string): string {
  const digits = phoneDigits.replace(/\D/g, "");
  if (!digits) {
    throw new Error("A WhatsApp number is required.");
  }
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Link that opens Google Maps searching for the shop's address. */
export function googleMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
