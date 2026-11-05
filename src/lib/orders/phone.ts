/**
 * Kenyan mobile numbers.
 *
 * Customers type numbers in many ways: "0712 345 678", "0712-345-678",
 * "+254712345678", "254712345678" or "712345678". We store one form,
 * international digits without "+" (254712345678), which is also what
 * wa.me links and M-Pesa expect.
 */
export function normalizeKenyanPhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  const m = digits.match(/^(?:\+?254|0)?([17]\d{8})$/);
  return m ? `254${m[1]}` : null;
}

/** 254712345678 → "0712 345 678" */
export function formatKenyanPhone(normalized: string): string {
  const local = `0${normalized.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}
