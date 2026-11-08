import { z } from "zod";
import { CATEGORY_KINDS } from "@/lib/catalog/kinds";
import { attributesInput, cleanAttributes, STORAGE_TYPE_OPTIONS } from "@/lib/catalog/specs";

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

export { STORAGE_TYPE_OPTIONS as STORAGE_TYPES } from "@/lib/catalog/specs";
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
    condition: z.union([z.literal(""), z.enum(["brand_new", "ex_uk", "refurbished", "used"])]),
    warranty: text(120),
    description: text(5000),
    priceKes: requiredInt(1, 10_000_000, "Enter the price in whole shillings"),
    compareAtPriceKes: optionalInt(1, 10_000_000, "Enter a whole number, or leave empty"),
    processor: text(80),
    ramGb: optionalInt(1, 512, "Enter RAM in GB, e.g. 8"),
    storageGb: optionalInt(1, 16384, "Enter storage in GB, e.g. 256 (1 TB = 1024)"),
    storageType: z.union([z.literal(""), z.enum(STORAGE_TYPE_OPTIONS as [string, ...string[]])]),
    graphics: text(80),
    display: text(80),
    operatingSystem: text(60),
    /**
     * The category's kind, so the form's checks match its fields. The server
     * ignores what the browser sends and looks the kind up from the category.
     */
    kind: z.enum(CATEGORY_KINDS),
    /** Category-specific details; checked per kind in superRefine. */
    attributes: attributesInput,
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
    const attrs = cleanAttributes(v.kind, v.attributes);
    if (!attrs.ok) {
      for (const [key, message] of Object.entries(attrs.errors)) ctx.addIssue({ code: "custom", path: key.split("."), message });
    }
    const labels = new Set<string>();
    v.specs.forEach((s, i) => {
      if (!s.label && !s.value) return;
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
    // "16GB/512GB" → "16gb-512gb", not "16gb512gb".
    .replace(/[/\\|]/g, " ")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
