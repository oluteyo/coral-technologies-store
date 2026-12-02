import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { categories, departmentMedia, orderItems, orders, productImages, products, productSpecifications, promotions } from "@/lib/db/schema";
import {
  brandSlug,
  categories as fallbackCategories,
  majorBrands,
  PHONES_CATEGORY,
  phoneBrands,
  type BrandDef,
  type ProductKind,
} from "@/config/catalog";
import {
  BATTERY_MINIMUMS,
  PAGE_SIZE,
  PHONE_RAM_OPTIONS,
  PHONE_STORAGE_OPTIONS,
  RAM_OPTIONS,
  STORAGE_OPTIONS,
  features,
  generationPatterns,
  generationsOf,
  inFamily,
  ordinal,
  phonePriceRanges,
  priceRanges,
  processorFamilies,
  storageTypes,
  toTsQuery,
  type CatalogFilters,
  type FeatureKey,
  type ProcessorFamily,
  type StorageTypeKey,
} from "@/lib/catalog/filters";
import { conditionLabels, formatStorage, type Condition } from "@/lib/catalog/format";
import { toImageRef, type ImageRef } from "@/lib/storage/cloudinary";
import { isCategoryKind, type CategoryKind } from "@/lib/catalog/kinds";
import { departments, findDepartment, type Department, type DepartmentSlug, type SubRule } from "@/config/departments";
import type { Attributes } from "@/lib/catalog/specs";

/** Cache tag the admin dashboard revalidates after any product change. */
export const CATALOG_TAG = "catalog";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  condition: Condition | null;
  priceKes: number;
  compareAtPriceKes: number | null;
  stockQuantity: number;
  processor: string | null;
  ramGb: number | null;
  storageGb: number | null;
  storageType: string | null;
  isSample: boolean;
  /** Customer-facing warranty as entered by the shop, e.g. "6 months shop warranty". */
  warranty: string | null;
  image: ImageRef | null;
  /** For category-specific card details (see src/lib/catalog/card-specs.ts). */
  model: string | null;
  graphics: string | null;
  display: string | null;
  attributes: Attributes;
  category: { name: string; slug: string; kind: CategoryKind };
};

/**
 * Narrow the listing to one brand or category page. Laptop brand pages leave
 * phones out (excludeCategorySlug), so "Samsung laptops" shows no phones.
 */
export type CatalogScope = {
  brand?: string;
  categorySlug?: string;
  excludeCategorySlug?: string;
  /** The category's kind, so the filters show only what fits (no RAM filter for TVs). Not used in queries. */
  kind?: CategoryKind;
  /** One of the eight departments: every active category of its kinds (src/config/departments.ts). */
  department?: DepartmentSlug;
  /** A subcategory of that department, e.g. "macbooks". */
  sub?: string;
  /** Only genuine price drops: a higher earlier price was entered for the product. */
  deals?: boolean;
};

const textArray = (values: string[]) => sql`array[${sql.join(values.map((v) => sql`${v}`), sql`, `)}]::text[]`;

/**
 * A product detail equals one of the values (ignoring case), or, for a list
 * of options such as "Connections", includes one of them.
 */
function attrIn(key: string, values: (string | boolean)[]): SQL {
  const text = values.map((v) => String(v));
  const lower = text.map((v) => v.toLowerCase());
  return sql`(lower(${products.attributes}->>${key}) = any(${textArray(lower)}) or (jsonb_typeof(${products.attributes}->${key}) = 'array' and jsonb_exists_any(${products.attributes}->${key}, ${textArray(text)})))`;
}

function ruleSql(rule: SubRule): SQL {
  if ("category" in rule) return inArray(categories.slug, rule.category);
  if ("brand" in rule) return inArray(sql`lower(${products.brand})`, rule.brand);
  if ("notBrand" in rule) return sql`lower(${products.brand}) <> all(${textArray(rule.notBrand)})`;
  if ("values" in rule) return attrIn(rule.attr, rule.values);
  if ("pattern" in rule) return sql`coalesce(${products.attributes}->>${rule.attr}, '') ~* ${rule.pattern}`;
  return sql`${products.name} ~* ${rule.name}`;
}

const departmentOf = (scope: CatalogScope): Department | undefined =>
  scope.department ? findDepartment(scope.department) : undefined;

function scopeConditions(scope: CatalogScope): SQL[] {
  const c: SQL[] = [
    ...(scope.brand ? [sql`lower(${products.brand}) = ${scope.brand}`] : []),
    ...(scope.categorySlug ? [eq(categories.slug, scope.categorySlug)] : []),
    ...(scope.excludeCategorySlug ? [sql`${categories.slug} <> ${scope.excludeCategorySlug}`] : []),
  ];
  if (scope.deals) c.push(sql`${products.compareAtPriceKes} > ${products.priceKes}`);
  const d = departmentOf(scope);
  if (d) {
    c.push(inArray(categories.kind, d.kinds));
    const sub = scope.sub ? d.subcategories.find((x) => x.slug === scope.sub) : undefined;
    if (sub) c.push(or(...sub.rules.map(ruleSql)) ?? sql`false`);
  }
  return c;
}

/** The majors offered for a section: the department's brands, phone brands on phone pages, laptop brands elsewhere. */
const majorsFor = (scope: CatalogScope): BrandDef[] => {
  const d = departmentOf(scope);
  if (d) return d.brands.map((b) => ({ slug: brandSlug(b.match), name: b.name, match: b.match }));
  return scope.categorySlug === PHONES_CATEGORY ? phoneBrands : majorBrands;
};

/** The details a department filters by (its { attr } facets). */
const attrFacetsOf = (scope: CatalogScope) =>
  (departmentOf(scope)?.facets ?? []).flatMap((f) => (typeof f === "object" ? [f] : []));

const isProduction = () => process.env.VERCEL_ENV === "production";

/**
 * Conditions every public query shares: published, in an active category,
 * and never a sample listing on the live site (a second safeguard on top of
 * samples existing only in the preview database).
 */
function visibleConditions(): SQL[] {
  const c: SQL[] = [eq(products.isPublished, true), eq(categories.isActive, true)];
  if (isProduction()) c.push(eq(products.isSample, false));
  return c;
}

const cardColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  brand: products.brand,
  condition: products.condition,
  priceKes: products.priceKes,
  compareAtPriceKes: products.compareAtPriceKes,
  stockQuantity: products.stockQuantity,
  processor: products.processor,
  ramGb: products.ramGb,
  storageGb: products.storageGb,
  storageType: products.storageType,
  isSample: products.isSample,
  warranty: products.warranty,
  model: products.model,
  graphics: products.graphics,
  display: products.display,
  attributes: products.attributes,
  categoryName: categories.name,
  categorySlug: categories.slug,
  categoryKind: categories.kind,
};

type CardRow = Omit<ProductCardData, "image" | "category" | "attributes"> & {
  attributes: unknown;
  categoryName: string;
  categorySlug: string;
  categoryKind: string;
};

/** Attaches each product's first photo, in one extra query for the whole page. */
async function withImages(rows: CardRow[]): Promise<ProductCardData[]> {
  if (rows.length === 0) return [];
  const imgs = await getDb()
    .select()
    .from(productImages)
    .where(inArray(productImages.productId, rows.map((r) => r.id)))
    .orderBy(asc(productImages.productId), asc(productImages.position));
  const firstByProduct = new Map<string, (typeof imgs)[number]>();
  for (const img of imgs) {
    if (!firstByProduct.has(img.productId)) firstByProduct.set(img.productId, img);
  }
  return rows.map((r) => {
    const img = firstByProduct.get(r.id);
    const { categoryName, categorySlug, categoryKind, attributes, ...rest } = r;
    return {
      ...rest,
      attributes: (attributes ?? {}) as Attributes,
      category: { name: categoryName, slug: categorySlug, kind: (isCategoryKind(categoryKind) ? categoryKind : "other") as CategoryKind },
      image: img ? toImageRef(img) : null,
    };
  });
}

/**
 * Features come from the product's specifications (Admin → Products →
 * Specifications), e.g. "Touchscreen: Yes" or "Design: 360° convertible".
 */
const specMatches = (label: string, valuePattern: string) =>
  sql`exists (select 1 from ${productSpecifications} where ${productSpecifications.productId} = ${products.id} and lower(${productSpecifications.label}) = ${label} and ${productSpecifications.value} ~* ${valuePattern})`;

const featureSql: Record<FeatureKey, SQL> = {
  // New listings store these as Yes/No details; older ones as specifications.
  touch: sql`(${products.attributes}->>'touchscreen' = 'true' or ${specMatches("touchscreen", "^(yes|y|true)")})`,
  convertible: sql`(${products.attributes}->>'convertible' = 'true' or ${specMatches("design", "360|convertible|2-in-1|tablet")})`,
};

function filterConditions(f: CatalogFilters, scope: CatalogScope): SQL[] {
  const c = visibleConditions();

  c.push(...scopeConditions(scope));
  if (!scope.brand && f.brand.length) c.push(inArray(sql`lower(${products.brand})`, f.brand));
  if (!scope.categorySlug && f.category.length) c.push(inArray(categories.slug, f.category));

  if (f.condition.length) c.push(inArray(products.condition, f.condition));
  if (f.ram.length) c.push(inArray(products.ramGb, f.ram));
  if (f.storage.length) c.push(inArray(products.storageGb, f.storage));
  if (f.min !== undefined) c.push(gte(products.priceKes, f.min));
  if (f.max !== undefined) c.push(lte(products.priceKes, f.max));
  if (f.inStock) c.push(gt(products.stockQuantity, 0));

  if (f.processor.length) {
    const words = f.processor.flatMap((p) => processorFamilies[p].words);
    const any = or(...words.map((w) => sql`${products.processor} ILIKE ${`%${w}%`}`));
    if (any) c.push(any);
  }

  // Generation: 8 matches "(8th Gen)", "(6th/8th Gen)" and "i5-8365U", but not "18th".
  if (f.gen.length) {
    const any = or(
      // The structured Generation field (admin form)…
      inArray(sql`${products.attributes}->>'generation'`, f.gen.map(String)),
      // …or the generation written in the processor text.
      ...f.gen.flatMap(generationPatterns).map((re) => sql`${products.processor} ~* ${re}`),
    );
    if (any) c.push(any);
  }

  if (f.storageType.length) c.push(inArray(products.storageType, f.storageType.map((t) => storageTypes[t])));

  for (const feature of f.feature) c.push(featureSql[feature]);

  // Department details, battery health and warranty (department pages only).
  const allowed = new Set(attrFacetsOf(scope).map((a) => a.attr));
  for (const [key, values] of Object.entries(f.attr)) {
    if (allowed.has(key) && values.length) c.push(attrIn(key, values));
  }
  if (f.battery !== undefined) {
    c.push(sql`(case when coalesce(${products.attributes}->>'batteryHealth', '') ~ '^[0-9]{1,3}$' then (${products.attributes}->>'batteryHealth')::int else null end) >= ${f.battery}`);
  }
  if (f.warranty) c.push(sql`length(trim(coalesce(${products.warranty}, ''))) > 0`);

  const tsq = toTsQuery(f.q);
  if (tsq) c.push(sql`${products.searchVector} @@ to_tsquery('simple', ${tsq})`);

  return c;
}

function orderFor(f: CatalogFilters): SQL[] {
  const inStockFirst = sql`(${products.stockQuantity} > 0) DESC`;
  const tsq = toTsQuery(f.q);
  switch (f.sort) {
    case "price_asc":
      return [asc(products.priceKes), asc(products.id)];
    case "price_desc":
      return [desc(products.priceKes), asc(products.id)];
    case "newest":
      return [desc(products.createdAt), asc(products.id)];
    default: {
      // "Featured": the admin's chosen order. Becomes real popularity once
      // order data exists (Stage 4+).
      const relevance = tsq
        ? [sql`ts_rank(${products.searchVector}, to_tsquery('simple', ${tsq})) DESC`]
        : [];
      return [
        inStockFirst,
        ...relevance,
        desc(products.isFeatured),
        asc(products.featuredRank),
        desc(products.createdAt),
        asc(products.id),
      ];
    }
  }
}

export async function listProducts(
  filters: CatalogFilters,
  scope: CatalogScope = {},
): Promise<{ items: ProductCardData[]; total: number; pageCount: number }> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const db = getDb();
  const where = and(...filterConditions(filters, scope));

  const [{ total }] = await db
    .select({ total: count() })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(where);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);

  const rows = await db
    .select(cardColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(where)
    .orderBy(...orderFor(filters))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return { items: await withImages(rows), total, pageCount };
}

export type FacetOption<T> = { value: T; label: string; count: number };

export type FacetOptions = {
  brands: FacetOption<string>[];
  conditions: FacetOption<Condition>[];
  processors: FacetOption<ProcessorFamily>[];
  generations: FacetOption<number>[];
  ram: FacetOption<number>[];
  storage: FacetOption<number>[];
  storageTypes: FacetOption<StorageTypeKey>[];
  features: FacetOption<FeatureKey>[];
  priceRanges: { label: string; min?: number; max?: number; count: number }[];
  priceMin: number | null;
  priceMax: number | null;
  /** Department details, in the department's order. */
  attributes: { key: string; label: string; options: FacetOption<string>[] }[];
  battery: FacetOption<number>[];
  warranty: number;
};

/**
 * Filter choices for the current section (whole shop, a brand or a category),
 * each with how many products match it. Common sizes are always offered so
 * customers see the full range; a choice with 0 still works and leads to a
 * "nothing matches, ask us on WhatsApp" message.
 */
export async function getFacetOptions(scope: CatalogScope = {}): Promise<FacetOptions> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const c = [...visibleConditions(), ...scopeConditions(scope)];
  const majors = majorsFor(scope);
  const phones = scope.categorySlug === PHONES_CATEGORY || scope.department === "smartphones";

  let rows: {
    brand: string;
    condition: Condition | null;
    processor: string | null;
    ramGb: number | null;
    storageGb: number | null;
    storageType: string | null;
    priceKes: number;
    touch: boolean;
    convertible: boolean;
    generation: string | null;
    attributes: Attributes | null;
    warranty: string | null;
  }[] = [];
  try {
    rows = await getDb()
      .select({
        brand: products.brand,
        condition: products.condition,
        processor: products.processor,
        ramGb: products.ramGb,
        storageGb: products.storageGb,
        storageType: products.storageType,
        priceKes: products.priceKes,
        touch: sql<boolean>`${featureSql.touch}`,
        convertible: sql<boolean>`${featureSql.convertible}`,
        generation: sql<string | null>`${products.attributes}->>'generation'`,
        attributes: products.attributes,
        warranty: products.warranty,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...c));
  } catch (error) {
    console.error("[catalog] filter options unavailable", error instanceof Error ? error.name : "");
  }

  const countBy = <K,>(keyOf: (r: (typeof rows)[number]) => K | K[] | null | undefined) => {
    const m = new Map<K, number>();
    for (const r of rows) {
      const k = keyOf(r);
      for (const v of Array.isArray(k) ? [...new Set(k)] : k == null ? [] : [k]) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return m;
  };

  // Brands: every major brand plus any other brand in stock; stocked ones first.
  const brandCounts = countBy((r) => r.brand.trim().toLowerCase());
  const brandNames = new Map(rows.map((r) => [r.brand.trim().toLowerCase(), r.brand.trim()]));
  for (const b of majors) if (!brandNames.has(b.match)) brandNames.set(b.match, b.name);
  const brands = [...brandNames.entries()]
    .map(([value, label]) => ({ value, label: majors.find((b) => b.match === value)?.name ?? label, count: brandCounts.get(value) ?? 0 }))
    .sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || a.label.localeCompare(b.label));

  const conditionCounts = countBy((r) => r.condition);
  const procCounts = countBy((r) => (Object.keys(processorFamilies) as ProcessorFamily[]).filter((f) => inFamily(r.processor, f)));
  const genCounts = countBy((r) => [...generationsOf(r.processor), ...(r.generation && /^\d{1,2}$/.test(r.generation) ? [Number(r.generation)] : [])]);
  const ramCounts = countBy((r) => r.ramGb);
  const storageCounts = countBy((r) => r.storageGb);
  const typeCounts = countBy((r) => r.storageType);
  const sizes = (standard: readonly number[], counts: Map<number, number>) =>
    [...new Set([...standard, ...counts.keys()])].sort((a, b) => a - b);
  const prices = rows.map((r) => r.priceKes);

  return {
    brands,
    conditions: [...conditionCounts.entries()].map(([value, count]) => ({ value, label: conditionLabels[value], count })),
    processors: (Object.keys(processorFamilies) as ProcessorFamily[]).map((value) => ({
      value,
      label: processorFamilies[value].label,
      count: procCounts.get(value) ?? 0,
    })),
    generations: [...genCounts.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([value, count]) => ({ value, label: `${ordinal(value)} Gen`, count })),
    ram: sizes(phones ? PHONE_RAM_OPTIONS : RAM_OPTIONS, ramCounts).map((value) => ({ value, label: `${value} GB`, count: ramCounts.get(value) ?? 0 })),
    storage: sizes(phones ? PHONE_STORAGE_OPTIONS : STORAGE_OPTIONS, storageCounts).map((value) => ({ value, label: formatStorage(value), count: storageCounts.get(value) ?? 0 })),
    storageTypes: (Object.entries(storageTypes) as [StorageTypeKey, string][])
      .map(([value, label]) => ({ value, label, count: typeCounts.get(label) ?? 0 }))
      .filter((t) => t.count > 0 || t.value === "ssd" || t.value === "hdd"),
    features: (Object.entries(features) as [FeatureKey, string][]).map(([value, label]) => ({
      value,
      label,
      count: rows.filter((r) => (value === "touch" ? r.touch : r.convertible)).length,
    })),
    attributes: attrFacetsOf(scope).map((a) => ({ key: a.attr, label: a.label, options: attrOptions(rows.map((r) => r.attributes?.[a.attr]), a.unit) })),
    battery: BATTERY_MINIMUMS.map((min) => ({
      value: min,
      label: `${min}% or more`,
      count: rows.filter((r) => Number(r.attributes?.batteryHealth) >= min).length,
    })),
    warranty: rows.filter((r) => r.warranty?.trim()).length,
    priceRanges: (departmentOf(scope)?.priceRanges ?? (phones ? phonePriceRanges : priceRanges)).map((p: { label: string; min?: number; max?: number }) => ({
      ...p,
      count: prices.filter((x) => (p.min === undefined || x >= p.min) && (p.max === undefined || x <= p.max)).length,
    })),
    priceMin: prices.length ? Math.min(...prices) : null,
    priceMax: prices.length ? Math.max(...prices) : null,
  };
}

/** Choices for one detail, with counts: lists count each entry, Yes/No details show as Yes and No. */
function attrOptions(values: (Attributes[string] | undefined)[], unit = ""): FacetOption<string>[] {
  const counts = new Map<string, number>();
  for (const v of values) {
    const list = Array.isArray(v) ? [...new Set(v)] : v === undefined || v === null || v === "" ? [] : [String(v)];
    for (const x of list) counts.set(x, (counts.get(x) ?? 0) + 1);
  }
  const label = (v: string) => (v === "true" ? "Yes" : v === "false" ? "No" : `${v}${unit}`);
  const numeric = [...counts.keys()].every((k) => /^\d+(\.\d+)?/.test(k));
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: label(value), count }))
    .sort((a, b) =>
      numeric ? parseFloat(a.value) - parseFloat(b.value) : a.value === "true" ? -1 : b.value === "true" ? 1 : a.label.localeCompare(b.label),
    );
}

export async function getProductBySlug(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const product = await getDb().query.products.findFirst({
    where: (p, { and, eq }) =>
      and(
        eq(p.slug, slug),
        eq(p.isPublished, true),
        ...(isProduction() ? [eq(p.isSample, false)] : []),
      ),
    with: {
      category: true,
      images: { orderBy: (i, { asc }) => [asc(i.position)] },
      specifications: { orderBy: (s, { asc }) => [asc(s.position)] },
    },
    columns: { searchVector: false },
  });
  if (!product || !product.category.isActive) return null;

  return {
    ...product,
    images: product.images.map(toImageRef).filter((i): i is ImageRef => i !== null),
  };
}

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

/**
 * Other configurations of the same product: same category, brand and model
 * (e.g. the same EliteBook with more RAM). Shown as choices on the product page.
 */
export async function getConfigurations(product: { id: string; categoryId: string; brand: string; model: string | null }) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const model = product.model?.trim();
  if (!model) return [];
  try {
    const rows = await getDb()
      .select(cardColumns)
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          ...visibleConditions(),
          eq(products.categoryId, product.categoryId),
          sql`lower(${products.brand}) = ${product.brand.trim().toLowerCase()}`,
          sql`lower(trim(${products.model})) = ${model.toLowerCase()}`,
        ),
      )
      .orderBy(asc(products.priceKes), asc(products.id))
      .limit(12);
    return rows.length > 1 ? withImages(rows) : [];
  } catch {
    return [];
  }
}

export async function getRelatedProducts(productId: string, categoryId: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const rows = await getDb()
    .select(cardColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...visibleConditions(), eq(products.categoryId, categoryId), ne(products.id, productId)))
    .orderBy(sql`(${products.stockQuantity} > 0) DESC`, desc(products.isFeatured), asc(products.featuredRank))
    .limit(10);
  return withImages(rows);
}

export type HomepageRows = {
  /** "Picked for you": products the shop chose to feature (Admin → Products → Featured). */
  picked: ProductCardData[];
  /** "Popular right now": most units in staff-confirmed orders over the last 90 days. Empty until there are sales. */
  popular: ProductCardData[];
  /** Latest arrivals, by the date the listing was created. */
  latest: ProductCardData[];
  /** Genuine price drops: a higher earlier price was entered. */
  deals: ProductCardData[];
  /** Accessories in stock, featured first. */
  accessories: ProductCardData[];
};

/** Orders staff have confirmed count as sales; pending and cancelled ones don't. */
const SOLD_STATUSES = ["confirmed", "processing", "shipped", "completed"] as const;

/**
 * Product rows for the homepage, from real records only. If the database
 * cannot be reached, empty rows are returned so the homepage still renders
 * its other sections (each empty row is simply left out).
 */
export async function getHomepageRows(): Promise<HomepageRows> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  try {
    const db = getDb();
    const base = () => db.select(cardColumns).from(products).innerJoin(categories, eq(products.categoryId, categories.id));
    const inStockFirst = sql`(${products.stockQuantity} > 0) DESC`;

    const sold = db
      .select({ productId: orderItems.productId, units: sql<number>`sum(${orderItems.quantity})`.as("units") })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(inArray(orders.status, [...SOLD_STATUSES]), sql`${orders.createdAt} > now() - interval '90 days'`, isNotNull(orderItems.productId)))
      .groupBy(orderItems.productId)
      .as("sold");

    const [picked, popular, latest, deals, accessories] = await Promise.all([
      base()
        .where(and(...visibleConditions(), eq(products.isFeatured, true)))
        .orderBy(inStockFirst, asc(products.featuredRank), desc(products.createdAt))
        .limit(12),
      db
        .select(cardColumns)
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .innerJoin(sold, eq(sold.productId, products.id))
        .where(and(...visibleConditions(), gt(products.stockQuantity, 0)))
        .orderBy(desc(sold.units), asc(products.id))
        .limit(12),
      base()
        .where(and(...visibleConditions(), gt(products.stockQuantity, 0)))
        .orderBy(desc(products.createdAt), asc(products.id))
        .limit(36),
      base()
        .where(and(...visibleConditions(), gt(products.stockQuantity, 0), sql`${products.compareAtPriceKes} > ${products.priceKes}`))
        .orderBy(sql`(${products.compareAtPriceKes} - ${products.priceKes})::float / ${products.compareAtPriceKes} DESC`, asc(products.id))
        .limit(12),
      base()
        .where(and(...visibleConditions(), gt(products.stockQuantity, 0), eq(categories.kind, "accessory")))
        .orderBy(desc(products.isFeatured), asc(products.featuredRank), desc(products.createdAt))
        .limit(12),
    ]);

    const [a, b, c, d, e] = await Promise.all([picked, popular, latest, deals, accessories].map(withImages));
    return { picked: a, popular: b, latest: c, deals: d, accessories: e };
  } catch (error) {
    console.error("[catalog] homepage rows unavailable", error instanceof Error ? error.name : "");
    return { picked: [], popular: [], latest: [], deals: [], accessories: [] };
  }
}

export type DepartmentSummary = {
  slug: DepartmentSlug;
  /** Products customers can see in it. */
  count: number;
  /** A real product photo from the department (a featured one first), for tiles and menus. */
  image: ImageRef | null;
  /** Products per subcategory slug. */
  subCounts: Record<string, number>;
  /** Brands with listed products, most products first. */
  brands: { match: string; name: string; count: number }[];
  /** The department's top featured (or newest) product, for the mega menu. */
  highlight: ProductCardData | null;
};

/**
 * One summary per department, for the header menus, homepage tiles and
 * department pages. Everything is counted from real listings.
 */
export async function getDepartmentSummaries(): Promise<DepartmentSummary[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const empty = (d: Department): DepartmentSummary => ({ slug: d.slug, count: 0, image: null, subCounts: {}, brands: [], highlight: null });
  try {
    const db = getDb();
    return await Promise.all(
      departments.map(async (d) => {
        const inDept = and(...visibleConditions(), inArray(categories.kind, d.kinds));
        const subCounts = d.subcategories.map((sub) =>
          sql<number>`count(*) filter (where ${or(...sub.rules.map(ruleSql))})`.mapWith(Number).as(`sub_${sub.slug.replace(/[^a-z0-9]/g, "_")}`),
        );
        const [totals, brandRows, top] = await Promise.all([
          db
            .select({ n: count(), ...Object.fromEntries(subCounts.map((c, i) => [`s${i}`, c])) })
            .from(products)
            .innerJoin(categories, eq(products.categoryId, categories.id))
            .where(inDept),
          db
            .select({ brand: sql<string>`min(${products.brand})`, key: sql<string>`lower(${products.brand})`, n: count() })
            .from(products)
            .innerJoin(categories, eq(products.categoryId, categories.id))
            .where(inDept)
            .groupBy(sql`lower(${products.brand})`)
            .orderBy(desc(count()))
            .limit(12),
          db
            .select(cardColumns)
            .from(products)
            .innerJoin(categories, eq(products.categoryId, categories.id))
            .where(and(inDept, sql`exists (select 1 from ${productImages} where ${productImages.productId} = ${products.id})`))
            .orderBy(sql`(${products.stockQuantity} > 0) DESC`, desc(products.isFeatured), asc(products.featuredRank), desc(products.createdAt))
            .limit(1),
        ]);
        const row = totals[0] as Record<string, number>;
        const [highlight] = await withImages(top);
        return {
          slug: d.slug,
          count: Number(row?.n ?? 0),
          image: highlight?.image ?? null,
          subCounts: Object.fromEntries(d.subcategories.map((sub, i) => [sub.slug, Number(row?.[`s${i}`] ?? 0)])),
          brands: brandRows.map((b) => ({ match: b.key, name: d.brands.find((x) => x.match === b.key)?.name ?? b.brand.trim(), count: Number(b.n) })),
          highlight: highlight ?? null,
        } satisfies DepartmentSummary;
      }),
    );
  } catch (error) {
    console.error("[catalog] department summaries unavailable", error instanceof Error ? error.name : "");
    return departments.map(empty);
  }
}

/** Current details for a list of products (wishlist, recently viewed), in the order given. */
export async function getProductsByIds(ids: string[]): Promise<ProductCardData[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const unique = [...new Set(ids)].filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)).slice(0, 48);
  if (unique.length === 0) return [];
  try {
    const rows = await getDb()
      .select(cardColumns)
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...visibleConditions(), inArray(products.id, unique)));
    const found = await withImages(rows);
    return unique.flatMap((id) => found.filter((p) => p.id === id));
  } catch {
    return [];
  }
}

/**
 * Category details for page headers. Errors are handled inside the cached
 * function (Next.js reports errors thrown from a cached scope even if the
 * caller catches them).
 *
 * Returns the category, `null` if it doesn't exist or is hidden, or
 * `undefined` if the database couldn't be reached (the caller then falls
 * back to built-in names so the page still renders).
 */
export async function getCategoryBySlug(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  try {
    return (
      (await getDb().query.categories.findFirst({
        where: (c, { and, eq }) => and(eq(c.slug, slug), eq(c.isActive, true)),
      })) ?? null
    );
  } catch (error) {
    console.error("[catalog] category lookup failed", error);
    return undefined;
  }
}

export type CartProduct = ProductCardData & { model: string | null };

/**
 * Current details for the products in a cart. Not cached: the cart and
 * checkout must always show live prices and stock. Products that are no
 * longer on sale are simply absent from the result.
 */
export async function getProductsForCart(productIds: string[]): Promise<CartProduct[]> {
  if (productIds.length === 0) return [];
  const rows = await getDb()
    .select(cardColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...visibleConditions(), inArray(products.id, productIds)));
  const withImgs = await withImages(rows);
  return withImgs.map((p, i) => ({ ...p, model: rows[i].model }));
}

export type NavCategory = { slug: string; name: string; blurb: string };

/**
 * Categories for the shop menu, footer and homepage, from the database so
 * the owner's changes appear. Falls back to the built-in list if the
 * database can't be reached.
 */
export async function getActiveCategories(): Promise<NavCategory[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  try {
    const rows = await getDb()
      .select({ slug: categories.slug, name: categories.name, description: categories.description })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder), asc(categories.name));
    return rows.map((r) => ({ slug: r.slug, name: r.name, blurb: r.description ?? "" }));
  } catch (error) {
    console.error("[catalog] categories unavailable, using defaults", error instanceof Error ? error.name : "");
    return fallbackCategories.map((c) => ({ slug: c.slug, name: c.name, blurb: c.blurb }));
  }
}

export type ActivePromotion = {
  id: string;
  title: string;
  message: string | null;
  linkUrl: string | null;
  linkLabel: string | null;
  placement: "hero" | "strip";
  image: ImageRef | null;
  /** Plain-language discount label, e.g. "15% off" — informational only, never a real price change. */
  discount: string | null;
};

/** Promotions switched on and within their dates (checked by the database clock). */
export async function getActivePromotions(): Promise<ActivePromotion[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  try {
    const rows = await getDb()
      .select({
        id: promotions.id,
        title: promotions.title,
        message: promotions.message,
        linkUrl: promotions.linkUrl,
        linkLabel: promotions.linkLabel,
        placement: promotions.placement,
        imagePublicId: promotions.imagePublicId,
        imageAlt: promotions.imageAlt,
        discountType: promotions.discountType,
        discountValue: promotions.discountValue,
      })
      .from(promotions)
      .where(
        and(
          eq(promotions.isActive, true),
          sql`(${promotions.startsAt} IS NULL OR ${promotions.startsAt} <= now())`,
          sql`(${promotions.endsAt} IS NULL OR ${promotions.endsAt} > now())`,
        ),
      )
      .orderBy(asc(promotions.sortOrder))
      .limit(8);
    return rows.map(({ imagePublicId, imageAlt, placement, discountType, discountValue, ...p }) => ({
      ...p,
      placement: placement === "hero" ? "hero" : "strip",
      // Shown with object-cover, so the stored size is only nominal.
      image: imagePublicId ? toImageRef({ cloudinaryPublicId: imagePublicId, alt: imageAlt || p.title, width: 1600, height: 1000 }) : null,
      discount: discountType && discountValue ? (discountType === "percentage" ? `${discountValue}% off` : `KES ${discountValue.toLocaleString()} off`) : null,
    }));
  } catch {
    return [];
  }
}

/** Department tile photos chosen in Admin → Website (slug → photo). */
export async function getDepartmentMedia(): Promise<Record<string, ImageRef>> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  try {
    const rows = await getDb().select().from(departmentMedia);
    return Object.fromEntries(
      rows.flatMap((r) => {
        const ref = toImageRef({ cloudinaryPublicId: r.imagePublicId, alt: r.imageAlt || "", width: 1200, height: 1200 });
        return ref ? [[r.slug, ref]] : [];
      }),
    );
  } catch {
    return {};
  }
}

export type BrandSummary = BrandDef & {
  /** Products customers can see (published, in an active category). */
  count: number;
};

/**
 * Every brand customers can browse: the major brands (always shown, so
 * shoppers can ask for one) plus any other brand that has products listed.
 * Counts come from the database; if it can't be reached, counts are 0.
 */
/** Brands with counts: laptop brands (everything except phones) or phone brands. */
export async function getBrands(kind: ProductKind = "laptops"): Promise<BrandSummary[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const counts = new Map<string, { name: string; count: number }>();
  try {
    const rows = await getDb()
      .select({ brand: products.brand, n: count() })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          ...visibleConditions(),
          ...scopeConditions(kind === "phones" ? { categorySlug: PHONES_CATEGORY } : { excludeCategorySlug: PHONES_CATEGORY }),
        ),
      )
      .groupBy(products.brand);
    for (const r of rows) {
      const name = r.brand.trim();
      const key = name.toLowerCase();
      const prev = counts.get(key);
      counts.set(key, { name: prev?.name ?? name, count: (prev?.count ?? 0) + Number(r.n) });
    }
  } catch (error) {
    console.error("[catalog] brand counts unavailable", error instanceof Error ? error.name : "");
  }

  const list = kind === "phones" ? phoneBrands : majorBrands;
  const known = new Set(list.map((b) => b.match));
  const majors = list.map((b) => ({ ...b, count: counts.get(b.match)?.count ?? 0 }));
  const others = [...counts.entries()]
    .filter(([key]) => !known.has(key) && brandSlug(key))
    .map(([key, v]) => ({ slug: brandSlug(v.name), name: v.name, match: key, count: v.count }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...majors, ...others];
}

export async function findBrand(slug: string, kind: ProductKind = "laptops"): Promise<BrandSummary | null> {
  return (await getBrands(kind)).find((b) => b.slug === slug) ?? null;
}
