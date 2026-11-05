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
import { categories, productImages, products, promotions } from "@/lib/db/schema";
import { brandSlug, categories as fallbackCategories, majorBrands, type BrandDef } from "@/config/catalog";
import {
  PAGE_SIZE,
  processorFamilies,
  toTsQuery,
  type CatalogFilters,
  type ProcessorFamily,
} from "@/lib/catalog/filters";
import type { Condition } from "@/lib/catalog/format";
import { toImageRef, type ImageRef } from "@/lib/storage/cloudinary";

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
  image: ImageRef | null;
};

/** Narrow the listing to one brand or category page. */
export type CatalogScope = { brand?: string; categorySlug?: string };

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
};

type CardRow = Omit<ProductCardData, "image">;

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
    return { ...r, image: img ? toImageRef(img) : null };
  });
}

function filterConditions(f: CatalogFilters, scope: CatalogScope): SQL[] {
  const c = visibleConditions();

  const brands = [...f.brand, ...(scope.brand ? [scope.brand] : [])];
  if (scope.brand) c.push(sql`lower(${products.brand}) = ${scope.brand}`);
  else if (brands.length) c.push(inArray(sql`lower(${products.brand})`, brands));

  if (scope.categorySlug) c.push(eq(categories.slug, scope.categorySlug));
  else if (f.category.length) c.push(inArray(categories.slug, f.category));

  if (f.condition.length) c.push(inArray(products.condition, f.condition));
  if (f.ram.length) c.push(inArray(products.ramGb, f.ram));
  if (f.storage.length) c.push(inArray(products.storageGb, f.storage));
  if (f.min !== undefined) c.push(gte(products.priceKes, f.min));
  if (f.max !== undefined) c.push(lte(products.priceKes, f.max));
  if (f.inStock) c.push(gt(products.stockQuantity, 0));

  if (f.processor.length) {
    const any = or(
      ...f.processor.map(
        (p) => sql`${products.processor} ILIKE ${processorFamilies[p].pattern}`,
      ),
    );
    if (any) c.push(any);
  }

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

export type FacetOptions = {
  brands: string[];
  conditions: Condition[];
  processors: ProcessorFamily[];
  ram: number[];
  storage: number[];
  priceMin: number | null;
  priceMax: number | null;
};

/** Filter choices that actually exist in the current scope, so no filter leads to nothing. */
export async function getFacetOptions(scope: CatalogScope = {}): Promise<FacetOptions> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const c = visibleConditions();
  if (scope.brand) c.push(sql`lower(${products.brand}) = ${scope.brand}`);
  if (scope.categorySlug) c.push(eq(categories.slug, scope.categorySlug));

  const rows = await getDb()
    .select({
      brand: products.brand,
      condition: products.condition,
      processor: products.processor,
      ramGb: products.ramGb,
      storageGb: products.storageGb,
      priceKes: products.priceKes,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...c));

  const uniq = <T,>(xs: (T | null)[]) => [...new Set(xs.filter((x): x is T => x !== null))];
  const procs = new Set<ProcessorFamily>();
  for (const r of rows) {
    const text = r.processor?.toLowerCase() ?? "";
    for (const [key, fam] of Object.entries(processorFamilies)) {
      if (text.includes(fam.pattern.replaceAll("%", ""))) procs.add(key as ProcessorFamily);
    }
  }
  const prices = rows.map((r) => r.priceKes);

  return {
    brands: uniq(rows.map((r) => r.brand)).sort(),
    conditions: uniq(rows.map((r) => r.condition)),
    processors: (Object.keys(processorFamilies) as ProcessorFamily[]).filter((k) => procs.has(k)),
    ram: uniq(rows.map((r) => r.ramGb)).sort((a, b) => a - b),
    storage: uniq(rows.map((r) => r.storageGb)).sort((a, b) => a - b),
    priceMin: prices.length ? Math.min(...prices) : null,
    priceMax: prices.length ? Math.max(...prices) : null,
  };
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
    .limit(4);
  return withImages(rows);
}

export type HomepageRows = {
  featured: ProductCardData[];
  latest: ProductCardData[];
  offers: ProductCardData[];
};

/**
 * Product rows for the homepage. If the database cannot be reached, empty
 * rows are returned so the homepage still renders its other sections.
 */
export async function getHomepageRows(): Promise<HomepageRows> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  try {
    const base = () =>
      getDb()
        .select(cardColumns)
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id));
    const inStockFirst = sql`(${products.stockQuantity} > 0) DESC`;

    const [featured, latest, offers] = await Promise.all([
      base()
        .where(and(...visibleConditions(), eq(products.isFeatured, true)))
        .orderBy(inStockFirst, asc(products.featuredRank))
        .limit(8),
      base()
        .where(and(...visibleConditions(), gt(products.stockQuantity, 0)))
        .orderBy(desc(products.createdAt))
        .limit(8),
      base()
        .where(and(...visibleConditions(), isNotNull(products.compareAtPriceKes), gt(products.stockQuantity, 0)))
        .orderBy(desc(sql`${products.compareAtPriceKes} - ${products.priceKes}`))
        .limit(8),
    ]);

    return {
      featured: await withImages(featured),
      latest: await withImages(latest),
      offers: await withImages(offers),
    };
  } catch (error) {
    console.error("[catalog] homepage rows unavailable", error);
    return { featured: [], latest: [], offers: [] };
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
    .select({ ...cardColumns, model: products.model })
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

export type ActivePromotion = { id: string; title: string; message: string | null; linkUrl: string | null; linkLabel: string | null };

/** Promotions switched on and within their dates (checked by the database clock). */
export async function getActivePromotions(): Promise<ActivePromotion[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  try {
    return await getDb()
      .select({ id: promotions.id, title: promotions.title, message: promotions.message, linkUrl: promotions.linkUrl, linkLabel: promotions.linkLabel })
      .from(promotions)
      .where(
        and(
          eq(promotions.isActive, true),
          sql`(${promotions.startsAt} IS NULL OR ${promotions.startsAt} <= now())`,
          sql`(${promotions.endsAt} IS NULL OR ${promotions.endsAt} > now())`,
        ),
      )
      .orderBy(asc(promotions.sortOrder))
      .limit(3);
  } catch {
    return [];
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
export async function getBrands(): Promise<BrandSummary[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const counts = new Map<string, { name: string; count: number }>();
  try {
    const rows = await getDb()
      .select({ brand: products.brand, n: count() })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...visibleConditions()))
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

  const known = new Set(majorBrands.map((b) => b.match));
  const majors = majorBrands.map((b) => ({ ...b, count: counts.get(b.match)?.count ?? 0 }));
  const others = [...counts.entries()]
    .filter(([key]) => !known.has(key) && brandSlug(key))
    .map(([key, v]) => ({ slug: brandSlug(v.name), name: v.name, match: key, count: v.count }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...majors, ...others];
}

export async function findBrand(slug: string): Promise<BrandSummary | null> {
  return (await getBrands()).find((b) => b.slug === slug) ?? null;
}
