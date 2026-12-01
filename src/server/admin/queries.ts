import "server-only";

import { and, asc, count, desc, eq, gt, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import {
  categories,
  inventoryMovements,
  orderItems,
  orders,
  productImages,
  products,
  promotionProducts,
  promotions,
  departmentMedia,
  users,
} from "@/lib/db/schema";
import type { OrderStatus } from "@/lib/orders/labels";
import { toImageRef } from "@/lib/storage/cloudinary";

/**
 * Read-only queries for the admin dashboard. Never cached: staff must
 * always see current orders and stock. Callers check permissions first.
 */

export async function getLowStockThreshold() {
  const row = await getDb().query.storeSettings.findFirst({ columns: { lowStockThreshold: true } });
  return row?.lowStockThreshold ?? 3;
}

// ---------------------------------------------------------------- overview
export async function getOverview() {
  await connection();
  const db = getDb();
  const threshold = await getLowStockThreshold();
  const [statusCounts, [productCount], lowStock, recent] = await Promise.all([
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ n: count() }).from(products).where(eq(products.isSample, false)),
    db
      .select({ id: products.id, name: products.name, slug: products.slug, stock: products.stockQuantity, isPublished: products.isPublished })
      .from(products)
      .where(lte(products.stockQuantity, threshold))
      .orderBy(asc(products.stockQuantity), asc(products.name))
      .limit(10),
    db
      .select({
        id: orders.id,
        reference: orders.reference,
        customerName: orders.customerName,
        totalKes: orders.totalKes,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(8),
  ]);
  const byStatus = Object.fromEntries(statusCounts.map((r) => [r.status, r.n])) as Partial<Record<OrderStatus, number>>;
  return {
    totalOrders: statusCounts.reduce((s, r) => s + r.n, 0),
    byStatus,
    totalProducts: productCount.n,
    lowStock,
    threshold,
    recent,
  };
}

// ------------------------------------------------------------------ orders
export const ORDERS_PAGE_SIZE = 25;

/** "active" = confirmed, being prepared, or on its way. */
export type OrderFilter = OrderStatus | "active";

export async function listOrders(f: { q?: string; status?: OrderFilter; page: number }) {
  await connection();
  const where: SQL[] = [];
  if (f.status === "active") where.push(inArray(orders.status, ["confirmed", "processing", "shipped"]));
  else if (f.status) where.push(eq(orders.status, f.status));
  if (f.q) {
    const q = f.q.trim();
    const digits = q.replace(/\D/g, "");
    const conds: SQL[] = [ilike(orders.reference, `%${q.replace(/[%_\\]/g, "")}%`), ilike(orders.customerName, `%${q.replace(/[%_\\]/g, "")}%`)];
    if (digits.length >= 6) conds.push(ilike(orders.customerPhone, `%${digits.replace(/^0/, "")}%`));
    const any = or(...conds);
    if (any) where.push(any);
  }
  const db = getDb();
  const cond = where.length ? and(...where) : undefined;
  const [[{ total }], rows] = await Promise.all([
    db.select({ total: count() }).from(orders).where(cond),
    db
      .select({
        id: orders.id,
        reference: orders.reference,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        fulfilmentMethod: orders.fulfilmentMethod,
        totalKes: orders.totalKes,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        createdAt: orders.createdAt,
        itemCount: sql<number>`(select coalesce(sum(${orderItems.quantity}), 0)::int from ${orderItems} where ${orderItems.orderId} = ${orders.id})`,
      })
      .from(orders)
      .where(cond)
      .orderBy(desc(orders.createdAt))
      .limit(ORDERS_PAGE_SIZE)
      .offset((f.page - 1) * ORDERS_PAGE_SIZE),
  ]);
  return { rows, total, pageCount: Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE)) };
}

export async function getOrderForAdmin(id: string) {
  await connection();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = getDb();
  const order = await db.query.orders.findFirst({
    where: (o, { eq }) => eq(o.id, id),
    columns: { accessTokenHash: false, clientIpHash: false },
    with: {
      items: { orderBy: (i, { asc }) => [asc(i.position)] },
      events: { orderBy: (e, { desc }) => [desc(e.createdAt)] },
      payments: { orderBy: (p, { desc }) => [desc(p.createdAt)], columns: { rawCallback: false } },
    },
  });
  if (!order) return null;
  const productIds = order.items.map((i) => i.productId).filter((x): x is string => Boolean(x));
  const stock = productIds.length
    ? await db.select({ id: products.id, stock: products.stockQuantity }).from(products).where(inArray(products.id, productIds))
    : [];
  const [customer] = await db
    .select({ orderCount: count() })
    .from(orders)
    .where(eq(orders.customerId, order.customerId));
  return {
    ...order,
    stockByProduct: Object.fromEntries(stock.map((s) => [s.id, s.stock])) as Record<string, number>,
    customerOrderCount: customer?.orderCount ?? 1,
  };
}
export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getOrderForAdmin>>>;

// ---------------------------------------------------------------- products
export async function listProductsForAdmin(f: { q?: string; categoryId?: string; show?: "all" | "published" | "hidden" | "low" }) {
  await connection();
  const db = getDb();
  const threshold = await getLowStockThreshold();
  const where: SQL[] = [];
  if (f.q) {
    const q = `%${f.q.replace(/[%_\\]/g, "")}%`;
    const any = or(ilike(products.name, q), ilike(products.brand, q), ilike(products.model, q), ilike(products.slug, q));
    if (any) where.push(any);
  }
  if (f.categoryId) where.push(eq(products.categoryId, f.categoryId));
  if (f.show === "published") where.push(eq(products.isPublished, true));
  if (f.show === "hidden") where.push(eq(products.isPublished, false));
  if (f.show === "low") where.push(lte(products.stockQuantity, threshold));

  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      brand: products.brand,
      condition: products.condition,
      priceKes: products.priceKes,
      compareAtPriceKes: products.compareAtPriceKes,
      stock: products.stockQuantity,
      isPublished: products.isPublished,
      isFeatured: products.isFeatured,
      isSample: products.isSample,
      categoryName: categories.name,
      updatedAt: products.updatedAt,
      imageCount: sql<number>`(select count(*)::int from ${productImages} where ${productImages.productId} = ${products.id})`,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(products.updatedAt))
    .limit(500);
  return { rows, threshold };
}

export async function getProductForEdit(id: string) {
  await connection();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const product = await getDb().query.products.findFirst({
    where: (p, { eq }) => eq(p.id, id),
    columns: { searchVector: false },
    with: {
      images: { orderBy: (i, { asc }) => [asc(i.position)] },
      specifications: { orderBy: (s, { asc }) => [asc(s.position)] },
      category: { columns: { kind: true } },
    },
  });
  if (!product) return null;
  return {
    ...product,
    imageRefs: product.images.map((img) => ({ id: img.id, ref: toImageRef(img), alt: img.alt })),
  };
}
export type EditableProduct = NonNullable<Awaited<ReturnType<typeof getProductForEdit>>>;

export async function listCategoriesForAdmin() {
  await connection();
  return getDb()
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      sortOrder: categories.sortOrder,
      isActive: categories.isActive,
      kind: categories.kind,
      productCount: sql<number>`(select count(*)::int from ${products} where ${products.categoryId} = ${categories.id})`,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

// --------------------------------------------------------------- inventory
export async function getInventory(f: { q?: string; show?: "all" | "low" | "out" }) {
  await connection();
  const db = getDb();
  const threshold = await getLowStockThreshold();
  const where: SQL[] = [];
  if (f.q) {
    const q = `%${f.q.replace(/[%_\\]/g, "")}%`;
    const any = or(ilike(products.name, q), ilike(products.brand, q), ilike(products.model, q));
    if (any) where.push(any);
  }
  if (f.show === "low") where.push(and(gt(products.stockQuantity, 0), lte(products.stockQuantity, threshold)) as SQL);
  if (f.show === "out") where.push(eq(products.stockQuantity, 0));

  const [items, movements] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        brand: products.brand,
        stock: products.stockQuantity,
        isPublished: products.isPublished,
        isSample: products.isSample,
      })
      .from(products)
      .where(where.length ? and(...where) : undefined)
      .orderBy(asc(products.stockQuantity), asc(products.name))
      .limit(500),
    db
      .select({
        id: inventoryMovements.id,
        productName: products.name,
        quantityChange: inventoryMovements.quantityChange,
        reason: inventoryMovements.reason,
        note: inventoryMovements.note,
        createdAt: inventoryMovements.createdAt,
        actorName: users.name,
      })
      .from(inventoryMovements)
      .innerJoin(products, eq(products.id, inventoryMovements.productId))
      .leftJoin(users, sql`${users.id}::text = ${inventoryMovements.createdBy}`)
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(50),
  ]);
  return { items, movements, threshold };
}

// ------------------------------------------------------------------ website
export async function getSettingsForAdmin() {
  await connection();
  return getDb().query.storeSettings.findFirst();
}

/** The photo saved for each shop category (Admin → Website → Category photos). */
export async function listDepartmentMediaForAdmin() {
  await connection();
  return getDb().select().from(departmentMedia);
}

/** Promotions plus the time they were read, to label each as showing, scheduled or ended. */
export async function listPromotionsForAdmin() {
  await connection();
  const db = getDb();
  const [rows, links] = await Promise.all([
    db.select().from(promotions).orderBy(asc(promotions.sortOrder), desc(promotions.createdAt)),
    db.select({ promotionId: promotionProducts.promotionId, productId: promotionProducts.productId }).from(promotionProducts),
  ]);
  const byPromotion = new Map<string, string[]>();
  for (const l of links) byPromotion.set(l.promotionId, [...(byPromotion.get(l.promotionId) ?? []), l.productId]);
  return {
    rows: rows.map((p) => ({ ...p, productIds: byPromotion.get(p.id) ?? [] })),
    now: Date.now(),
  };
}

/** Lightweight product list for the "selected products" picker on a promotion. */
export async function listProductsForPicker() {
  await connection();
  return getDb()
    .select({ id: products.id, name: products.name, brand: products.brand, categoryName: categories.name })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .orderBy(asc(products.brand), asc(products.name));
}

// -------------------------------------------------------------------- staff
export async function listStaff() {
  await connection();
  return getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      banned: users.banned,
      createdAt: users.createdAt,
      hasPassword: sql<boolean>`exists (select 1 from accounts a where a.user_id = ${users.id} and a.password is not null)`,
    })
    .from(users)
    .orderBy(asc(users.createdAt));
}

