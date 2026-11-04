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

/** Processor families customers filter by, matched against the processor text. */
export const processorFamilies = {
  "core-i3": { label: "Intel Core i3", pattern: "%core i3%" },
  "core-i5": { label: "Intel Core i5", pattern: "%core i5%" },
  "core-i7": { label: "Intel Core i7", pattern: "%core i7%" },
  "core-i9": { label: "Intel Core i9", pattern: "%core i9%" },
  "core-ultra": { label: "Intel Core Ultra", pattern: "%core ultra%" },
  "ryzen-3": { label: "AMD Ryzen 3", pattern: "%ryzen 3%" },
  "ryzen-5": { label: "AMD Ryzen 5", pattern: "%ryzen 5%" },
  "ryzen-7": { label: "AMD Ryzen 7", pattern: "%ryzen 7%" },
  "ryzen-9": { label: "AMD Ryzen 9", pattern: "%ryzen 9%" },
  celeron: { label: "Intel Celeron / Pentium", pattern: "%celeron%" },
} as const;
export type ProcessorFamily = keyof typeof processorFamilies;

export const conditionValues = ["brand_new", "ex_uk", "refurbished"] as const;

export const PAGE_SIZE = 24;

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
  min: kesAmount.catch(undefined),
  max: kesAmount.catch(undefined),
  inStock: z.preprocess((v) => first(v) === "1", z.boolean()),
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
  min?: number;
  max?: number;
  inStock: boolean;
  sort: SortKey;
  page: number;
};

export function parseFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const parsed = filterSchema.safeParse(params);
  const f = parsed.success
    ? (parsed.data as CatalogFilters)
    : ({ brand: [], category: [], condition: [], processor: [], ram: [], storage: [], inStock: false, sort: "featured", page: 1 } as CatalogFilters);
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
  if (f.min !== undefined) p.set("min", String(f.min));
  if (f.max !== undefined) p.set("max", String(f.max));
  if (f.inStock) p.set("inStock", "1");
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
