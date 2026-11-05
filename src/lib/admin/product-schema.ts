import { z } from "zod";

/**
 * Product form rules, shared by the admin form (instant feedback) and the
 * server action (the check that counts). Number inputs arrive as text.
 */
const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`);

const optionalInt = (min: number, max: number, message: string) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(String(v).replace(/[,\s]/g, ""))),
    z.number({ error: message }).int(message).min(min, message).max(max, message).optional(),
  );

const requiredInt = (min: number, max: number, message: string) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(String(v).replace(/[,\s]/g, ""))),
    z.number({ error: message }).int(message).min(min, message).max(max, message),
  );

export const STORAGE_TYPES = ["SSD", "HDD", "SSD + HDD", "eMMC"] as const;
export const BRAND_SUGGESTIONS = [
  // Laptops
  "Dell", "HP", "Lenovo", "Apple", "Asus", "Acer", "Microsoft", "MSI", "Samsung", "Toshiba", "Huawei",
  // Phones
  "Tecno", "Infinix", "Itel", "Xiaomi", "Oppo", "Vivo", "Realme", "Honor", "Nokia", "Google", "OnePlus",
] as const;

/**
 * Phone details asked for on the form when the category is Phones. They are
 * saved as ordinary specifications (label + value), so the shop's spec table
 * shows them and the owner can still edit them as extra specifications.
 */
export const PHONE_DETAILS = [
  { label: "Battery", placeholder: "e.g. 5000 mAh" },
  { label: "Main camera", placeholder: "e.g. 50 MP + 12 MP + 5 MP" },
  { label: "Front camera", placeholder: "e.g. 32 MP" },
  { label: "Network", options: ["5G", "4G"] },
  { label: "SIM", options: ["Dual SIM", "Single SIM", "Dual SIM + eSIM", "eSIM only"] },
  { label: "Colour", placeholder: "e.g. Awesome Navy" },
] as const;

export const PHONE_BRAND_SUGGESTIONS = [
  "Samsung", "Apple", "Tecno", "Infinix", "Itel", "Xiaomi", "Oppo", "Vivo", "Realme", "Huawei", "Honor", "Nokia", "Google", "OnePlus",
] as const;

export const productFormSchema = z
  .object({
    name: text(120).min(3, "Enter the product name"),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .max(80)
      .refine((v) => v === "" || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v), "Use lower-case letters, numbers and dashes"),
    brand: text(40).min(1, "Enter the brand"),
    model: text(80),
    categoryId: z.uuid("Choose a category"),
    // "" = not shown to customers.
    condition: z.union([z.literal(""), z.enum(["brand_new", "ex_uk", "refurbished"])]),
    warranty: text(120),
    description: text(5000),
    priceKes: requiredInt(1, 10_000_000, "Enter the price in whole shillings"),
    compareAtPriceKes: optionalInt(1, 10_000_000, "Enter a whole number, or leave empty"),
    processor: text(80),
    ramGb: optionalInt(1, 512, "Enter RAM in GB, e.g. 8"),
    storageGb: optionalInt(1, 16384, "Enter storage in GB, e.g. 256 (1 TB = 1024)"),
    storageType: z.union([z.literal(""), z.enum(STORAGE_TYPES)]),
    graphics: text(80),
    display: text(80),
    operatingSystem: text(60),
    specs: z
      .array(z.object({ label: text(40), value: text(120) }))
      .max(20, "Up to 20 extra specifications"),
    isPublished: z.boolean(),
    isFeatured: z.boolean(),
    featuredRank: requiredInt(0, 1000, "Enter a number from 0 to 1000"),
    /** Only used when creating: opening stock, recorded as a movement. */
    initialStock: optionalInt(0, 1000, "Enter a whole number from 0 to 1000"),
  })
  .superRefine((v, ctx) => {
    if (v.compareAtPriceKes !== undefined && v.compareAtPriceKes <= v.priceKes) {
      ctx.addIssue({
        code: "custom",
        path: ["compareAtPriceKes"],
        message: "The previous price must be higher than the current price, or leave it empty",
      });
    }
    const labels = new Set<string>();
    v.specs.forEach((s, i) => {
      if (!s.label && !s.value) return;
      // A phone detail left empty (e.g. "Colour") is simply not shown.
      if (!s.value && PHONE_DETAILS.some((d) => d.label.toLowerCase() === s.label.trim().toLowerCase())) return;
      if (!s.label) ctx.addIssue({ code: "custom", path: ["specs", i, "label"], message: "Add a label" });
      if (!s.value) ctx.addIssue({ code: "custom", path: ["specs", i, "value"], message: "Add a value" });
      const key = s.label.toLowerCase();
      if (key && labels.has(key)) ctx.addIssue({ code: "custom", path: ["specs", i, "label"], message: "Used twice" });
      labels.add(key);
    });
  });

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
