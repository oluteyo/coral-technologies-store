"use server";

import { randomUUID } from "node:crypto";
import { and, asc, eq, max, ne, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { categories, inventoryMovements, orderItems, productImages, productSpecifications, products } from "@/lib/db/schema";
import { allFields, cleanAttributes, derivedColumns, type Attributes, type CategoryKind, type CoreColumn } from "@/lib/catalog/specs";
import { productFormSchema, slugify, type ProductFormValues } from "@/lib/admin/product-schema";
import {
  deleteUploadedImage,
  getUploadedImage,
  MAX_UPLOAD_BYTES,
  signProductUpload,
} from "@/lib/storage/cloudinary-admin";
import { ActionError, adminAction } from "@/server/admin/action";
import { CATALOG_TAG } from "@/server/catalog";
import { violates } from "@/server/db-errors";

const blank = (v: string) => (v === "" ? null : v);

/**
 * Product columns for saving. Columns the category's form doesn't use are
 * cleared (e.g. SSD/HDD type on a phone), and the processor/display summary
 * is filled from the structured details when left empty.
 */
function columns(v: ProductFormValues, slug: string, kind: CategoryKind, attributes: Attributes) {
  const used = new Set<CoreColumn>(allFields(kind).flatMap((f) => (f.column ? [f.column] : [])));
  const keep = <T,>(col: CoreColumn, value: T) => (used.has(col) ? value : null);
  const derived = derivedColumns(kind, attributes, { processor: blank(v.processor), graphics: blank(v.graphics) });
  return {
    slug,
    name: v.name,
    brand: v.brand,
    model: blank(v.model),
    categoryId: v.categoryId,
    condition: v.condition || null,
    warranty: blank(v.warranty),
    description: blank(v.description),
    priceKes: v.priceKes,
    compareAtPriceKes: v.compareAtPriceKes ?? null,
    processor: keep("processor", derived.processor),
    ramGb: keep("ramGb", v.ramGb ?? null),
    storageGb: keep("storageGb", v.storageGb ?? null),
    storageType: keep("storageType", blank(v.storageType)),
    graphics: keep("graphics", derived.graphics),
    display: derived.display,
    operatingSystem: keep("operatingSystem", blank(v.operatingSystem)),
    attributes,
    isPublished: v.isPublished,
    isFeatured: v.isFeatured,
    featuredRank: v.featuredRank,
  };
}

/** Picks a free URL slug: the one given, or one made from the name (-2, -3 … if taken). */
async function freeSlug(wanted: string, name: string, exceptId?: string) {
  const base = wanted || slugify(name) || "product";
  const db = getDb();
  for (let n = 1; n < 50; n++) {
    const candidate = n === 1 ? base : `${base.slice(0, 76)}-${n}`;
    const clash = await db
      .select({ id: products.id })
      .from(products)
      .where(exceptId ? and(eq(products.slug, candidate), ne(products.id, exceptId)) : eq(products.slug, candidate))
      .limit(1);
    if (!clash.length) return candidate;
    if (wanted) throw new ActionError(`The web address "${wanted}" is already used by another product.`);
  }
  throw new ActionError("Couldn't find a free web address for this product. Enter one yourself.");
}

function friendly(error: unknown): never {
  if (violates(error, "products_compare_at_higher")) throw new ActionError("The previous price must be higher than the current price.");
  if (violates(error, "products_slug_unique")) throw new ActionError("That web address is already used by another product.");
  if (violates(error, "products_category_id")) throw new ActionError("Choose a valid category.");
  throw error;
}

/** Create or update a product, its specifications and (when new) its opening stock. */
export async function saveProduct(input: unknown) {
  return adminAction(
    "products:write",
    z.object({ id: z.uuid().optional(), values: productFormSchema }),
    input,
    async ({ id, values }, user) => {
      const db = getDb();
      // The category decides the form; never trust the kind the browser sent.
      const [category] = await db.select({ kind: categories.kind }).from(categories).where(eq(categories.id, values.categoryId)).limit(1);
      if (!category) return { ok: false, message: "Choose a valid category.", fieldErrors: { "values.categoryId": "Choose a valid category" } };
      const attrs = cleanAttributes(category.kind, values.attributes);
      if (!attrs.ok) {
        const fieldErrors = Object.fromEntries(Object.entries(attrs.errors).map(([k, m]) => [`values.${k}`, m]));
        return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
      }
      const slug = await freeSlug(values.slug, values.name, id);
      const specs = values.specs.filter((s) => s.label && s.value);
      const productId = id ?? randomUUID();

      try {
        if (id) {
          const exists = await db.select({ id: products.id }).from(products).where(eq(products.id, id)).limit(1);
          if (!exists.length) throw new ActionError("This product no longer exists.");
          // One batch = one transaction: product and specs change together.
          await db.batch([
            db.update(products).set(columns(values, slug, category.kind, attrs.attributes)).where(eq(products.id, id)),
            db.delete(productSpecifications).where(eq(productSpecifications.productId, id)),
            ...(specs.length
              ? [db.insert(productSpecifications).values(specs.map((s, i) => ({ productId: id, label: s.label, value: s.value, position: i })))]
              : []),
          ]);
        } else {
          const opening = values.initialStock ?? 0;
          await db.batch([
            db.insert(products).values({ id: productId, ...columns(values, slug, category.kind, attrs.attributes) }),
            ...(specs.length
              ? [db.insert(productSpecifications).values(specs.map((s, i) => ({ productId, label: s.label, value: s.value, position: i })))]
              : []),
            ...(opening > 0
              ? [db.insert(inventoryMovements).values({ productId, quantityChange: opening, reason: "initial_stock" as const, note: "Opening stock", createdBy: user.id })]
              : []),
          ]);
        }
      } catch (error) {
        if (error instanceof ActionError) throw error;
        friendly(error);
      }

      updateTag(CATALOG_TAG);
      return { ok: true, message: id ? "Product saved." : "Product created.", data: { id: productId, slug } };
    },
  );
}

/**
 * Deletes a product that has never been stocked or ordered. Anything with
 * history is hidden instead, so stock and order records stay complete.
 */
export async function deleteProduct(input: unknown) {
  return adminAction("products:write", z.object({ id: z.uuid() }), input, async ({ id }) => {
    const db = getDb();
    const [[moves], [ordered]] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(inventoryMovements).where(eq(inventoryMovements.productId, id)),
      db.select({ n: sql<number>`count(*)::int` }).from(orderItems).where(eq(orderItems.productId, id)),
    ]);
    if (moves.n > 0 || ordered.n > 0) {
      throw new ActionError("This product has stock or order history, so it can't be deleted. Untick “Show in shop” to hide it instead.");
    }
    const imgs = await db.select({ publicId: productImages.cloudinaryPublicId }).from(productImages).where(eq(productImages.productId, id));
    const deleted = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
    if (!deleted.length) throw new ActionError("This product no longer exists.");
    await Promise.all(imgs.map((i) => deleteUploadedImage(i.publicId)));
    updateTag(CATALOG_TAG);
    return { ok: true, message: "Product deleted." };
  });
}

// ------------------------------------------------------------------ photos

export async function getUploadSignature(input: unknown) {
  return adminAction(
    "products:write",
    z.object({ productId: z.uuid() }),
    input,
    async () => {
      const signature = signProductUpload();
      if (!signature) throw new ActionError("Photo uploads aren't set up yet (Cloudinary API key missing).");
      return { ok: true, data: { ...signature, maxBytes: MAX_UPLOAD_BYTES } };
    },
  );
}

/** Links a photo that was just uploaded to Cloudinary to a product. */
export async function attachImage(input: unknown) {
  return adminAction(
    "products:write",
    z.object({ productId: z.uuid(), publicId: z.string().max(200), alt: z.string().trim().max(150) }),
    input,
    async ({ productId, publicId, alt }) => {
      const img = await getUploadedImage(publicId);
      if (!img) throw new ActionError("Cloudinary doesn't have that photo. Try uploading it again.");
      if (img.bytes > MAX_UPLOAD_BYTES) throw new ActionError("That photo is larger than 10 MB.");

      const db = getDb();
      const product = await db.select({ name: products.name }).from(products).where(eq(products.id, productId)).limit(1);
      if (!product.length) throw new ActionError("This product no longer exists.");
      const [{ last }] = await db.select({ last: max(productImages.position) }).from(productImages).where(eq(productImages.productId, productId));
      try {
        await db.insert(productImages).values({
          productId,
          cloudinaryPublicId: img.publicId,
          alt: alt || product[0].name,
          width: img.width,
          height: img.height,
          position: (last ?? -1) + 1,
        });
      } catch (error) {
        if (violates(error, "product_images_position_uq")) throw new ActionError("Two photos were added at once. Refresh and try again.");
        throw error;
      }
      updateTag(CATALOG_TAG);
      refresh();
      return { ok: true, message: "Photo added." };
    },
  );
}

export async function removeImage(input: unknown) {
  return adminAction("products:write", z.object({ imageId: z.uuid() }), input, async ({ imageId }) => {
    const db = getDb();
    const [img] = await db.delete(productImages).where(eq(productImages.id, imageId)).returning();
    if (!img) throw new ActionError("That photo was already removed.");
    await deleteUploadedImage(img.cloudinaryPublicId);
    await renumber(img.productId);
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, message: "Photo removed." };
  });
}

/** Moves a photo one place earlier or later. The first photo is the main one. */
export async function moveImage(input: unknown) {
  return adminAction(
    "products:write",
    z.object({ imageId: z.uuid(), direction: z.enum(["up", "down"]) }),
    input,
    async ({ imageId, direction }) => {
      const db = getDb();
      const [img] = await db.select().from(productImages).where(eq(productImages.id, imageId));
      if (!img) throw new ActionError("Photo not found.");
      const list = await db.select().from(productImages).where(eq(productImages.productId, img.productId)).orderBy(asc(productImages.position));
      const i = list.findIndex((x) => x.id === imageId);
      const j = direction === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= list.length) return { ok: true };
      [list[i], list[j]] = [list[j], list[i]];
      await writeOrder(list.map((x) => x.id));
      updateTag(CATALOG_TAG);
      refresh();
      return { ok: true };
    },
  );
}

async function renumber(productId: string) {
  const list = await getDb().select({ id: productImages.id }).from(productImages).where(eq(productImages.productId, productId)).orderBy(asc(productImages.position));
  await writeOrder(list.map((x) => x.id));
}

/** Rewrites positions in one transaction (via temporary negative values to dodge the unique index). */
async function writeOrder(ids: string[]) {
  if (!ids.length) return;
  const db = getDb();
  await db.batch([
    ...ids.map((id, n) => db.update(productImages).set({ position: -1 - n }).where(eq(productImages.id, id))),
    ...ids.map((id, n) => db.update(productImages).set({ position: n }).where(eq(productImages.id, id))),
  ] as unknown as Parameters<typeof db.batch>[0]);
}
