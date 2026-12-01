import { sql, type SQL } from "drizzle-orm";
import type { CategoryKind } from "../../catalog/kinds";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/** PostgreSQL full-text search vector (not built into Drizzle). */
const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// ---------------------------------------------------------------------------
// Categories – managed by the admin; slugs form the /category/<slug> URLs.
// ---------------------------------------------------------------------------
/** Kinds of category: decides the admin's specification form (src/lib/catalog/kinds.ts). */
export { CATEGORY_KINDS, type CategoryKind } from "../../catalog/kinds";

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    kind: text("kind").$type<CategoryKind>().notNull().default("other"),
    ...timestamps,
  },
  (t) => [
    check("categories_slug_format", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check(
      "categories_kind_valid",
      sql`${t.kind} IN ('laptop', 'phone', 'desktop', 'aio', 'tablet', 'monitor', 'tv', 'audio', 'accessory', 'networking', 'other')`,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
export const productCondition = pgEnum("product_condition", [
  "brand_new",
  "ex_uk",
  "refurbished",
  "used",
]);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    model: text("model"),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    description: text("description"),
    /** Optional: when empty, the shop doesn't show a condition at all. */
    condition: productCondition("condition"),
    /** Customer-facing warranty, e.g. "6 months shop warranty". */
    warranty: text("warranty"),

    /** Whole Kenya shillings. Integers avoid floating-point rounding errors. */
    priceKes: integer("price_kes").notNull(),
    /** Earlier price, shown struck through when higher than the current price. */
    compareAtPriceKes: integer("compare_at_price_kes"),

    /**
     * Current stock. Never edited directly: it is kept in step with
     * inventory_movements by a database trigger (see migration 0002).
     */
    stockQuantity: integer("stock_quantity").notNull().default(0),

    /** Common specs as real columns so they can be filtered and indexed. */
    processor: text("processor"),
    ramGb: integer("ram_gb"),
    storageGb: integer("storage_gb"),
    storageType: text("storage_type"),
    graphics: text("graphics"),
    display: text("display"),
    operatingSystem: text("operating_system"),
    /**
     * Category-specific details (generation, series, battery health, refresh
     * rate…), keyed as defined in src/lib/catalog/specs.ts and validated there
     * before saving. Queryable with ->> and indexed with GIN.
     */
    attributes: jsonb("attributes").$type<Record<string, string | number | boolean | string[]>>().notNull().default({}),

    isPublished: boolean("is_published").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    /** Admin-chosen order for "Featured" sorting; lower comes first. */
    featuredRank: integer("featured_rank").notNull().default(1000),
    /** Sample listings exist only in the preview database and are never sold. */
    isSample: boolean("is_sample").notNull().default(false),

    searchVector: tsvector("search_vector")
      .notNull()
      .generatedAlwaysAs(
        (): SQL => sql`
          setweight(to_tsvector('simple', coalesce(${products.name}, '')), 'A') ||
          setweight(to_tsvector('simple', coalesce(${products.brand}, '') || ' ' || coalesce(${products.model}, '')), 'A') ||
          setweight(to_tsvector('simple', coalesce(${products.processor}, '') || ' ' || coalesce(${products.graphics}, '')), 'B') ||
          setweight(to_tsvector('simple', coalesce(${products.description}, '')), 'C')`,
      ),
    ...timestamps,
  },
  (t) => [
    check("products_slug_format", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check("products_price_positive", sql`${t.priceKes} > 0`),
    check(
      "products_compare_at_higher",
      sql`${t.compareAtPriceKes} IS NULL OR ${t.compareAtPriceKes} > ${t.priceKes}`,
    ),
    check("products_stock_non_negative", sql`${t.stockQuantity} >= 0`),
    check("products_ram_positive", sql`${t.ramGb} IS NULL OR ${t.ramGb} > 0`),
    check("products_storage_positive", sql`${t.storageGb} IS NULL OR ${t.storageGb} > 0`),
    check("products_attributes_object", sql`jsonb_typeof(${t.attributes}) = 'object'`),
    index("products_category_idx").on(t.categoryId),
    index("products_brand_idx").on(t.brand),
    index("products_price_idx").on(t.priceKes),
    index("products_created_idx").on(t.createdAt),
    index("products_listing_idx").on(t.isPublished, t.isFeatured, t.featuredRank),
    index("products_ram_idx").on(t.ramGb),
    index("products_storage_idx").on(t.storageGb),
    index("products_search_idx").using("gin", t.searchVector),
    index("products_attributes_idx").using("gin", t.attributes),
  ],
);

// ---------------------------------------------------------------------------
// Product images – files live in Cloudinary; we store the reference only.
// ---------------------------------------------------------------------------
export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    cloudinaryPublicId: text("cloudinary_public_id").notNull(),
    alt: text("alt").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("product_images_position_uq").on(t.productId, t.position),
    check("product_images_size_positive", sql`${t.width} > 0 AND ${t.height} > 0`),
  ],
);

// ---------------------------------------------------------------------------
// Extra specifications – flexible label/value pairs (battery, ports, weight…)
// ---------------------------------------------------------------------------
export const productSpecifications = pgTable(
  "product_specifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    value: text("value").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [
    uniqueIndex("product_specifications_label_uq").on(t.productId, t.label),
    index("product_specifications_product_idx").on(t.productId, t.position),
  ],
);

// ---------------------------------------------------------------------------
// Inventory movements – an append-only record of every stock change.
// ---------------------------------------------------------------------------
export const inventoryReason = pgEnum("inventory_reason", [
  "initial_stock",
  "restock",
  "sale",
  "customer_return",
  "adjustment",
  "damaged",
  "order_cancelled", // stock returned when a confirmed order is cancelled
]);

export const inventoryMovements = pgTable(
  "inventory_movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    /** Positive adds stock, negative removes it. */
    quantityChange: integer("quantity_change").notNull(),
    reason: inventoryReason("reason").notNull(),
    note: text("note"),
    /** Filled once admin accounts exist (Stage 5). */
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("inventory_movements_nonzero", sql`${t.quantityChange} <> 0`),
    index("inventory_movements_product_idx").on(t.productId, t.createdAt),
  ],
);

// ---------------------------------------------------------------------------
// Promotions – homepage banners the admin can schedule.
// ---------------------------------------------------------------------------
export const promotions = pgTable(
  "promotions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    message: text("message"),
    /** Internal path such as /shop?sort=price_asc or /product/... */
    linkUrl: text("link_url"),
    linkLabel: text("link_label"),
    /**
     * Where it shows: "hero" = a slide in the homepage banner (needs a photo),
     * "strip" = a seasonal promotion card further down the homepage.
     */
    placement: text("placement").notNull().default("strip"),
    /** Cloudinary photo (Admin → Website), optional for strips. */
    imagePublicId: text("image_public_id"),
    imageAlt: text("image_alt"),
    isActive: boolean("is_active").notNull().default(true),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    sortOrder: integer("sort_order").notNull().default(0),

    /**
     * Informational discount badge shown on the card/banner (e.g. "15% off",
     * "KES 2,000 off"). This never changes a product's actual price — real
     * prices only ever come from products.priceKes / compareAtPriceKes — it
     * only labels a promotion that the admin is running some other way
     * (in-store, a voucher code, etc).
     */
    discountType: text("discount_type"),
    discountValue: integer("discount_value"),

    /**
     * What the promotion is about: the whole site, one category, or a
     * hand-picked set of products (see promotion_products below).
     */
    scope: text("scope").notNull().default("site"),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    check("promotions_dates_order", sql`${t.startsAt} IS NULL OR ${t.endsAt} IS NULL OR ${t.endsAt} > ${t.startsAt}`),
    check("promotions_internal_link", sql`${t.linkUrl} IS NULL OR ${t.linkUrl} ~ '^/[^/]'`),
    check("promotions_placement_valid", sql`${t.placement} IN ('hero', 'strip')`),
    check("promotions_scope_valid", sql`${t.scope} IN ('site', 'category', 'products')`),
    check("promotions_scope_category", sql`${t.scope} <> 'category' OR ${t.categoryId} IS NOT NULL`),
    check("promotions_discount_type_valid", sql`${t.discountType} IS NULL OR ${t.discountType} IN ('percentage', 'fixed_amount')`),
    check("promotions_discount_paired", sql`(${t.discountType} IS NULL) = (${t.discountValue} IS NULL)`),
    check("promotions_discount_value_positive", sql`${t.discountValue} IS NULL OR ${t.discountValue} > 0`),
    check("promotions_discount_percentage_range", sql`${t.discountType} <> 'percentage' OR ${t.discountValue} <= 100`),
  ],
);

/**
 * Which products a "products"-scoped promotion applies to (eligibility).
 * Purely a record of which products the promotion is about — it never
 * changes stock or price, and a product can be in more than one promotion.
 */
export const promotionProducts = pgTable(
  "promotion_products",
  {
    promotionId: uuid("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.promotionId, t.productId] }),
    index("promotion_products_product_idx").on(t.productId),
  ],
);

/**
 * A photo for each shop department's tile and banner (Admin → Website →
 * Category photos). Departments themselves are fixed in code
 * (src/config/departments.ts); this only holds their pictures.
 */
export const departmentMedia = pgTable(
  "department_media",
  {
    slug: text("slug").primaryKey(),
    imagePublicId: text("image_public_id").notNull(),
    imageAlt: text("image_alt"),
    ...timestamps,
  },
  (t) => [
    check(
      "department_media_slug_valid",
      sql`${t.slug} IN ('laptops', 'smartphones', 'accessories', 'tvs', 'monitors', 'desktops', 'all-in-one', 'sound-bars')`,
    ),
  ],
);
