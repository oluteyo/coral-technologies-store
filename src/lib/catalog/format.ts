/** Display helpers shared by product cards, product pages and WhatsApp messages. */

const kes = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

export function formatKes(amount: number): string {
  return `KES ${kes.format(amount)}`;
}

export type Condition = "brand_new" | "ex_uk" | "refurbished" | "used";

export const conditionLabels: Record<Condition, string> = {
  brand_new: "Brand new",
  ex_uk: "Ex-UK",
  refurbished: "Refurbished",
  used: "Used",
};

/** Label for a condition, or null when the product has none set (nothing is shown). */
export function conditionLabel(condition: Condition | null | undefined): string | null {
  return condition ? conditionLabels[condition] : null;
}

/** Plain-language explanation shown on product pages. */
export const conditionHelp: Record<Condition, string> = {
  brand_new: "Unused, in its original packaging.",
  ex_uk: "Previously used in the UK and imported. Signs of light use are possible.",
  refurbished: "Previously used, then restored and tested before sale.",
  used: "Previously used. Ask us about its condition before you buy.",
};

export type Availability = "in_stock" | "low_stock" | "out_of_stock";

const LOW_STOCK = 2;

export function availabilityOf(stock: number): Availability {
  if (stock <= 0) return "out_of_stock";
  if (stock <= LOW_STOCK) return "low_stock";
  return "in_stock";
}

export const availabilityLabels: Record<Availability, string> = {
  in_stock: "In stock",
  low_stock: "Only a few left",
  out_of_stock: "Out of stock",
};

export function discountPercent(price: number, compareAt: number | null): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function formatStorage(gb: number): string {
  return gb >= 1024 && gb % 1024 === 0 ? `${gb / 1024} TB` : `${gb} GB`;
}
