import { z } from "zod";

/**
 * Turns the URL's search parameters into a safe, typed filter object.
 *
 * Anything a visitor types into the URL is untrusted. Zod drops unknown
 * values, caps lengths and converts numbers, so the database queries only
 * ever receive values we expect.
 */

export const sortOptions = {
  featured: "Featured",
  newest: "Latest arrivals",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
} as const;
export type SortKey = keyof typeof sortOptions;

/**
 * Processor families customers filter by, matched (case-insensitively)
 * against the product's processor text. A product matches a family if its
 * processor text contains any of the family's words.
 */
export const processorFamilies = {
  "core-i3": { label: "Intel Core i3", words: ["core i3"] },
  "core-i5": { label: "Intel Core i5", words: ["core i5"] },
  "core-i7": { label: "Intel Core i7", words: ["core i7"] },
  "core-i9": { label: "Intel Core i9", words: ["core i9"] },
  "core-ultra": { label: "Intel Core Ultra", words: ["core ultra"] },
  "core-m": { label: "Intel Core m3 / m5 / m7", words: ["core m3", "core m5", "core m7"] },
  celeron: { label: "Intel Celeron / Pentium", words: ["celeron", "pentium"] },
  "ryzen-3": { label: "AMD Ryzen 3", words: ["ryzen 3"] },
  "ryzen-5": { label: "AMD Ryzen 5", words: ["ryzen 5"] },
  "ryzen-7": { label: "AMD Ryzen 7", words: ["ryzen 7"] },
  "ryzen-9": { label: "AMD Ryzen 9", words: ["ryzen 9"] },
  "apple-m": { label: "Apple M-series", words: ["apple m"] },
} as const satisfies Record<string, { label: string; words: readonly string[] }>;
export type ProcessorFamily = keyof typeof processorFamilies;

/** Does this processor text belong to the family? (Same rule as the database filter.) */
export function inFamily(processor: string | null | undefined, family: ProcessorFamily): boolean {
  const text = processor?.toLowerCase() ?? "";
  return processorFamilies[family].words.some((w) => text.includes(w));
}

/**
 * Intel generations in the processor text. Understands both ways shops write it:
 *   "Intel Core i5 (6th/7th Gen)" → [6, 7]
 *   "Intel Core i5-8365U" → [8], "i7-1165G7" → [11], "i5-12450H" → [12]
 * (a model number starting with 1 uses two digits for the generation).
 */
export function generationsOf(processor: string | null | undefined): number[] {
  const text = processor ?? "";
  const named = [...text.matchAll(/(?:^|[^0-9])(\d{1,2})(?:st|nd|rd|th)\b/gi)].map((m) => Number(m[1]));
  const models = [...text.matchAll(/\bi[3579][- ]?(\d{4,5})(?!\d)/gi)].map((m) =>
    Number(m[1][0] === "1" ? m[1].slice(0, 2) : m[1][0]),
  );
  return [...new Set([...named, ...models])].filter((n) => n >= 1 && n <= 20);
}

/** The same rule as generationsOf, as PostgreSQL regular expressions (case-insensitive). */
export function generationPatterns(n: number): string[] {
  const named = `(^|[^0-9])${n}(st|nd|rd|th)([^a-z]|$)`;
  if (n < 2) return [named];
  const rest = n < 10 ? "[0-9]{3}" : "[0-9]{2,3}";
  return [named, `(^|[^a-z])i[3579][- ]?${n}${rest}([^0-9]|$)`];
}

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
}

/** Sizes always offered, so customers see the full range (plus any other size in stock). */
export const RAM_OPTIONS = [4, 8, 16, 32, 64] as const;
export const STORAGE_OPTIONS = [128, 256, 512, 1024, 2048] as const;
/** Phones come in different sizes. */
export const PHONE_RAM_OPTIONS = [2, 3, 4, 6, 8, 12, 16] as const;
export const PHONE_STORAGE_OPTIONS = [32, 64, 128, 256, 512, 1024] as const;

/** Storage types: URL value → the value stored on products. */
export const storageTypes = { ssd: "SSD", hdd: "HDD", "ssd-hdd": "SSD + HDD", emmc: "eMMC" } as const;
export type StorageTypeKey = keyof typeof storageTypes;

/** Features read from a product's specifications (see server/catalog featureSql). */
export const features = {
  touch: "Touchscreen",
  convertible: "2-in-1 / 360° convertible",
} as const;
export type FeatureKey = keyof typeof features;

/** One-tap price ranges (KES). */
export const priceRanges = [
  { label: "Under 25,000", max: 24_999 },
  { label: "25,000 – 35,000", min: 25_000, max: 34_999 },
  { label: "35,000 – 45,000", min: 35_000, max: 44_999 },
  { label: "45,000 – 60,000", min: 45_000, max: 59_999 },
  { label: "Over 60,000", min: 60_000 },
] as const satisfies readonly { label: string; min?: number; max?: number }[];

/** Phones sit at lower prices, so their shortcuts are spaced differently. */
export const phonePriceRanges = [
  { label: "Under 15,000", max: 14_999 },
  { label: "15,000 – 30,000", min: 15_000, max: 29_999 },
  { label: "30,000 – 60,000", min: 30_000, max: 59_999 },
  { label: "60,000 – 100,000", min: 60_000, max: 99_999 },
  { label: "Over 100,000", min: 100_000 },
] as const satisfies readonly { label: string; min?: number; max?: number }[];

export const conditionValues = ["brand_new", "ex_uk", "refurbished", "used"] as const;

export const PAGE_SIZE = 24;

/** Battery health choices for phones: "at least 80%" and so on. */
export const BATTERY_MINIMUMS = [80, 85, 90, 95] as const;

/** Accepts ?x=a&x=b, ?x=a or nothing, and always returns an array. */
/** Invalid entries are dropped, duplicates removed, and at most 12 kept. */
const list = <T>(item: z.ZodType<T>) =>
  z.unknown().optional().transform((v): T[] => {
    const raw = v === undefined ? [] : Array.isArray(v) ? v : [v];
    const valid = raw.flatMap((x) => {
      const r = item.safeParse(x);
      return r.success ? [r.data] : [];
    });
    return [...new Set(valid)].slice(0, 12);
  });

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

const kesAmount = z.preprocess(
  (v) => {
    const raw = first(v);
    // Digits only, optionally grouped with commas or spaces ("60,000").
    // Anything else ("lots", "-500") is ignored rather than guessed at.
    if (typeof raw !== "string" || !/^\d[\d,\s]*$/.test(raw.trim())) return undefined;
    return Number(raw.replace(/[^0-9]/g, ""));
  },
  z.number().int().min(0).max(10_000_000).optional(),
);

const filterSchema = z.object({
  q: z.preprocess(first, z.string().trim().max(100).optional().catch(undefined)),
  brand: list(z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,30}$/)),
  category: list(z.string().regex(/^[a-z0-9-]{1,60}$/)),
  condition: list(z.enum(conditionValues)),
  processor: list(
    z.string().refine((v): v is ProcessorFamily => v in processorFamilies),
  ),
  ram: list(z.coerce.number().int().positive().max(512)),
  storage: list(z.coerce.number().int().positive().max(16384)),
  gen: list(z.coerce.number().int().min(1).max(20)),
  storageType: list(z.string().refine((v): v is StorageTypeKey => v in storageTypes)),
  feature: list(z.string().refine((v): v is FeatureKey => v in features)),
  min: kesAmount.catch(undefined),
  max: kesAmount.catch(undefined),
  inStock: z.preprocess((v) => first(v) === "1", z.boolean()),
  warranty: z.preprocess((v) => first(v) === "1", z.boolean()),
  battery: z.preprocess(first, z.coerce.number().int().refine((n) => BATTERY_MINIMUMS.includes(n as never)).optional().catch(undefined)),
  sort: z.preprocess(
    first,
    z
      .string()
      .refine((v): v is SortKey => v in sortOptions)
      .catch("featured")
      .default("featured"),
  ),
  page: z.preprocess(first, z.coerce.number().int().min(1).max(500).catch(1).default(1)),
});

export type CatalogFilters = {
  q?: string;
  brand: string[];
  category: string[];
  condition: (typeof conditionValues)[number][];
  processor: ProcessorFamily[];
  ram: number[];
  storage: number[];
  gen: number[];
  storageType: StorageTypeKey[];
  feature: FeatureKey[];
  min?: number;
  max?: number;
  inStock: boolean;
  /** Only products with a warranty listed. */
  warranty: boolean;
  /** Smartphones: battery health of at least this percentage. */
  battery?: number;
  /**
   * Department details (src/config/departments.ts facets), from ?f_<detail>=…,
   * e.g. f_refreshRate=144Hz. Only the department's own details are used.
   */
  attr: Record<string, string[]>;
  sort: SortKey;
  page: number;
};

const attrValue = z.string().trim().min(1).max(60);

export function parseFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const parsed = filterSchema.safeParse(params);
  const f = parsed.success
    ? ({ ...parsed.data, attr: {} } as CatalogFilters)
    : ({ brand: [], category: [], condition: [], processor: [], ram: [], storage: [], gen: [], storageType: [], feature: [], inStock: false, warranty: false, attr: {}, sort: "featured", page: 1 } as CatalogFilters);
  // Details: f_<key>, at most 8 different details.
  for (const [name, value] of Object.entries(params)) {
    const key = /^f_([a-zA-Z][a-zA-Z0-9]{0,29})$/.exec(name)?.[1];
    if (!key || Object.keys(f.attr).length >= 8) continue;
    const values = list(attrValue).parse(value);
    if (values.length) f.attr[key] = values;
  }
  // A minimum above the maximum is almost certainly swapped.
  if (f.min !== undefined && f.max !== undefined && f.min > f.max) {
    [f.min, f.max] = [f.max, f.min];
  }
  if (!f.q) f.q = undefined;
  return f;
}

/** Builds a URL query string from filters, for links that change one setting. */
export function filtersToQuery(f: Partial<CatalogFilters>): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  f.brand?.forEach((v) => p.append("brand", v));
  f.category?.forEach((v) => p.append("category", v));
  f.condition?.forEach((v) => p.append("condition", v));
  f.processor?.forEach((v) => p.append("processor", v));
  f.ram?.forEach((v) => p.append("ram", String(v)));
  f.storage?.forEach((v) => p.append("storage", String(v)));
  f.gen?.forEach((v) => p.append("gen", String(v)));
  f.storageType?.forEach((v) => p.append("storageType", v));
  f.feature?.forEach((v) => p.append("feature", v));
  if (f.min !== undefined) p.set("min", String(f.min));
  if (f.max !== undefined) p.set("max", String(f.max));
  if (f.inStock) p.set("inStock", "1");
  if (f.warranty) p.set("warranty", "1");
  if (f.battery !== undefined) p.set("battery", String(f.battery));
  for (const [key, values] of Object.entries(f.attr ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
    values.forEach((v) => p.append(`f_${key}`, v));
  }
  if (f.sort && f.sort !== "featured") p.set("sort", f.sort);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/**
 * Converts free text into a safe prefix search for PostgreSQL, e.g.
 * "EliteBook i7" -> "elitebook:* & i7:*". Only letters and digits survive,
 * so the text can never change the meaning of the query.
 */
export function toTsQuery(q: string | undefined): string | null {
  if (!q) return null;
  const tokens = q.toLowerCase().match(/[a-z0-9]+/g)?.slice(0, 8) ?? [];
  return tokens.length ? tokens.map((t) => `${t}:*`).join(" & ") : null;
}
