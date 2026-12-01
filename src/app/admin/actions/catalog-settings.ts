"use server";

import { eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { categories, departmentMedia, products, promotionProducts, promotions, storeSettings } from "@/lib/db/schema";
import { slugify } from "@/lib/admin/product-schema";
import { normalizeKenyanPhone, formatKenyanPhone } from "@/lib/orders/phone";
import { ActionError, adminAction, optionalText } from "@/server/admin/action";
import { CATALOG_TAG } from "@/server/catalog";
import { violates } from "@/server/db-errors";
import { STORE_SETTINGS_TAG } from "@/server/store-settings";
import { CATEGORY_KINDS } from "@/lib/catalog/kinds";
import { DEPARTMENT_SLUGS, SHOP_KINDS } from "@/config/departments";
import { BANNER_FOLDER, getUploadedImage, MAX_UPLOAD_BYTES, signProductUpload } from "@/lib/storage/cloudinary-admin";

// --------------------------------------------------------------- categories

const categorySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter a name").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(60)
    .refine((v) => v === "" || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v), "Lower-case letters, numbers and dashes"),
  description: optionalText(160),
  sortOrder: z.coerce.number().int().min(0).max(1000),
  isActive: z.boolean(),
  /** Decides the product form for this category (laptop, phone, monitor…). */
  kind: z.enum(CATEGORY_KINDS, { error: "Choose what kind of products this category holds" }),
});

export async function saveCategory(input: unknown) {
  return adminAction("categories:write", categorySchema, input, async (v) => {
    const db = getDb();
    // The shop sells eight departments; networking, tablets and "other" are retired.
    // An existing category may keep its old kind (so it can still be edited or hidden),
    // but no category can be switched on with a retired kind.
    if (!SHOP_KINDS.includes(v.kind)) {
      const current = v.id ? await db.query.categories.findFirst({ where: (c, { eq }) => eq(c.id, v.id!), columns: { kind: true } }) : undefined;
      if (current?.kind !== v.kind) throw new ActionError("Choose one of the shop's departments for this category.");
      if (v.isActive) throw new ActionError("This kind of category is no longer sold in the shop, so it can't be shown. Change what's in it first.");
    }
    const values = {
      name: v.name,
      slug: v.slug || slugify(v.name),
      description: v.description,
      sortOrder: v.sortOrder,
      isActive: v.isActive,
      kind: v.kind,
    };
    try {
      if (v.id) {
        const r = await db.update(categories).set(values).where(eq(categories.id, v.id)).returning({ id: categories.id });
        if (!r.length) throw new ActionError("This category no longer exists.");
      } else {
        await db.insert(categories).values(values);
      }
    } catch (error) {
      if (violates(error, "categories_slug_unique")) throw new ActionError(`The web address "${values.slug}" is already used by another category.`);
      throw error;
    }
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, message: v.id ? "Category saved." : "Category added." };
  });
}

export async function deleteCategory(input: unknown) {
  return adminAction("categories:write", z.object({ id: z.uuid() }), input, async ({ id }) => {
    const db = getDb();
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(products).where(eq(products.categoryId, id));
    if (n > 0) throw new ActionError(`This category has ${n} product${n === 1 ? "" : "s"}. Move them first, or untick “Show in shop”.`);
    await db.delete(categories).where(eq(categories.id, id));
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, message: "Category deleted." };
  });
}

// ----------------------------------------------------------------- settings

export async function saveSettings(input: unknown) {
  return adminAction(
    "settings:write",
    z.object({
      storeName: z.string().trim().min(2).max(80),
      tagline: optionalText(120),
      phone: z.string().trim().refine((v) => normalizeKenyanPhone(v) !== null, "Enter a Kenyan mobile number"),
      whatsapp: z.string().trim().refine((v) => normalizeKenyanPhone(v) !== null, "Enter a Kenyan mobile number"),
      email: z.union([z.literal(""), z.email("Enter a valid email, or leave empty")]),
      addressBuilding: optionalText(80),
      addressFloor: optionalText(40),
      addressShop: optionalText(40),
      announcement: optionalText(160),
      deliveryFeeKes: z.coerce.number().int("Whole shillings").min(0).max(100_000),
      lowStockThreshold: z.coerce.number().int().min(0).max(100),
    }),
    input,
    async (v) => {
      const phone = normalizeKenyanPhone(v.phone)!;
      const r = await getDb()
        .update(storeSettings)
        .set({
          storeName: v.storeName,
          tagline: v.tagline,
          phoneDisplay: formatKenyanPhone(phone),
          phoneE164: `+${phone}`,
          whatsappNumber: normalizeKenyanPhone(v.whatsapp)!,
          email: v.email || null,
          addressBuilding: v.addressBuilding,
          addressFloor: v.addressFloor,
          addressShop: v.addressShop,
          announcement: v.announcement,
          deliveryFeeKes: v.deliveryFeeKes,
          lowStockThreshold: v.lowStockThreshold,
        })
        .where(eq(storeSettings.singleton, true))
        .returning({ id: storeSettings.id });
      if (!r.length) throw new ActionError("Shop settings are missing from the database.");
      updateTag(STORE_SETTINGS_TAG);
      refresh();
      return { ok: true, message: "Settings saved. The shop shows them straight away." };
    },
  );
}

// --------------------------------------------------------------------- hero

/** Internal links only ("/laptops", "/deals"), never another website. */
const internalHref = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "" || /^\/([^/\\]|$)[^\s]*$/.test(v), "Use a page on this site, starting with / (e.g. /laptops)");

export async function saveHero(input: unknown) {
  return adminAction(
    "settings:write",
    z.object({
      heroTitle: optionalText(80),
      heroText: optionalText(200),
      heroPrimaryLabel: optionalText(30),
      heroPrimaryHref: internalHref,
      heroSecondaryLabel: optionalText(30),
      heroSecondaryHref: internalHref,
      heroImageAlt: optionalText(150),
      /** "" removes the photo; otherwise the Cloudinary ID of a just-uploaded banner. */
      heroImagePublicId: z.string().max(200),
    }),
    input,
    async (v) => {
      let publicId: string | null = null;
      if (v.heroImagePublicId) {
        const current = await getDb().query.storeSettings.findFirst({ columns: { heroImagePublicId: true } });
        if (current?.heroImagePublicId === v.heroImagePublicId) publicId = v.heroImagePublicId;
        else {
          const img = await getUploadedImage(v.heroImagePublicId, BANNER_FOLDER);
          if (!img) throw new ActionError("Cloudinary doesn't have that photo. Try uploading it again.");
          publicId = img.publicId;
        }
      }
      const r = await getDb()
        .update(storeSettings)
        .set({
          heroTitle: v.heroTitle,
          heroText: v.heroText,
          heroPrimaryLabel: v.heroPrimaryLabel,
          heroPrimaryHref: v.heroPrimaryHref || null,
          heroSecondaryLabel: v.heroSecondaryLabel,
          heroSecondaryHref: v.heroSecondaryHref || null,
          heroImagePublicId: publicId,
          heroImageAlt: v.heroImageAlt,
        })
        .where(eq(storeSettings.singleton, true))
        .returning({ id: storeSettings.id });
      if (!r.length) throw new ActionError("Shop settings are missing from the database.");
      updateTag(STORE_SETTINGS_TAG);
      refresh();
      return { ok: true, message: "Homepage banner saved. Empty fields use the standard wording." };
    },
  );
}

export async function getHeroUploadSignature(input: unknown) {
  return adminAction("settings:write", z.object({}), input ?? {}, async () => {
    const signature = signProductUpload(BANNER_FOLDER);
    if (!signature) throw new ActionError("Photo uploads aren't set up yet (Cloudinary API key missing).");
    return { ok: true, data: { ...signature, maxBytes: MAX_UPLOAD_BYTES } };
  });
}

/**
 * A website photo from a form: "" means no photo; the photo already saved
 * is kept as it is; anything else must be a photo just uploaded to the
 * shop's banner folder on Cloudinary.
 */
async function checkedBannerPhoto(publicId: string, current: string | null | undefined): Promise<string | null> {
  if (!publicId) return null;
  if (current && current === publicId) return publicId;
  const img = await getUploadedImage(publicId, BANNER_FOLDER);
  if (!img) throw new ActionError("Cloudinary doesn't have that photo. Try uploading it again.");
  return img.publicId;
}

// --------------------------------------------------------------- promotions

const nairobiDate = (field: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), `Choose a ${field} date`)
    // A date picked in the form means that day in Kenya (UTC+3).
    .transform((v, ctx) => {
      if (v === "") return null;
      const d = new Date(`${v}T00:00:00+03:00`);
      if (Number.isNaN(d.getTime())) {
        ctx.addIssue({ code: "custom", message: `Choose a ${field} date` });
        return z.NEVER;
      }
      return d;
    });

export async function savePromotion(input: unknown) {
  return adminAction(
    "settings:write",
    z
      .object({
        id: z.uuid().optional(),
        title: z.string().trim().min(3, "Enter a title").max(80),
        message: optionalText(200),
        linkUrl: z
          .string()
          .trim()
          .max(200)
          .refine((v) => v === "" || /^\/[^/\\]/.test(v), "Use a link within this site, e.g. /shop or /brand/hp"),
        linkLabel: optionalText(30),
        startsAt: nairobiDate("start"),
        endsAt: nairobiDate("end"),
        isActive: z.boolean(),
        sortOrder: z.coerce.number().int().min(0).max(1000),
        /** "strip": a promotion card on the homepage; "hero": a slide in the homepage banner. */
        placement: z.enum(["strip", "hero"]).default("strip"),
        imagePublicId: z.string().max(200).default(""),
        /** Only sent when a photo is chosen. */
        imageAlt: optionalText(150).optional(),
        /** Informational badge only — never changes a product's real price. */
        discountType: z.enum(["none", "percentage", "fixed_amount"]).default("none"),
        discountValue: z.coerce.number().int().min(0).max(1_000_000).optional(),
        /** What the promotion is about: the whole site, one category, or hand-picked products. */
        scope: z.enum(["site", "category", "products"]).default("site"),
        categoryId: z.uuid().optional(),
        productIds: z.array(z.uuid()).default([]),
      })
      .superRefine((v, ctx) => {
        if (v.placement === "hero" && !v.imagePublicId) {
          ctx.addIssue({ code: "custom", path: ["imagePublicId"], message: "A banner slide needs a photo" });
        }
        if (v.startsAt && v.endsAt && v.endsAt <= v.startsAt) {
          ctx.addIssue({ code: "custom", path: ["endsAt"], message: "The end date must be after the start date" });
        }
        if (v.linkUrl && !v.linkLabel) ctx.addIssue({ code: "custom", path: ["linkLabel"], message: "Add button text for the link" });
        if (v.discountType !== "none" && !v.discountValue) {
          ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Enter a discount amount" });
        }
        if (v.discountType === "percentage" && v.discountValue !== undefined && v.discountValue > 100) {
          ctx.addIssue({ code: "custom", path: ["discountValue"], message: "A percentage discount can't be over 100" });
        }
        if (v.scope === "category" && !v.categoryId) {
          ctx.addIssue({ code: "custom", path: ["categoryId"], message: "Choose a category" });
        }
        if (v.scope === "products" && v.productIds.length === 0) {
          ctx.addIssue({ code: "custom", path: ["productIds"], message: "Pick at least one product" });
        }
      }),
    input,
    async (v) => {
      const db = getDb();
      // End dates are inclusive: a promotion ending 10 Nov runs all of 10 Nov.
      const endsAt = v.endsAt ? new Date(v.endsAt.getTime() + 24 * 60 * 60 * 1000) : null;
      const current = v.id ? await db.query.promotions.findFirst({ where: (p, { eq }) => eq(p.id, v.id!), columns: { imagePublicId: true } }) : undefined;
      const imagePublicId = await checkedBannerPhoto(v.imagePublicId, current?.imagePublicId);
      const values = {
        placement: v.placement,
        imagePublicId,
        imageAlt: imagePublicId ? (v.imageAlt ?? null) : null,
        title: v.title,
        message: v.message,
        linkUrl: v.linkUrl || null,
        linkLabel: v.linkUrl ? v.linkLabel : null,
        startsAt: v.startsAt,
        endsAt,
        isActive: v.isActive,
        sortOrder: v.sortOrder,
        discountType: v.discountType === "none" ? null : v.discountType,
        discountValue: v.discountType === "none" ? null : (v.discountValue ?? null),
        scope: v.scope,
        categoryId: v.scope === "category" ? (v.categoryId ?? null) : null,
      };
      let promotionId = v.id;
      if (v.id) {
        const r = await db.update(promotions).set(values).where(eq(promotions.id, v.id)).returning({ id: promotions.id });
        if (!r.length) throw new ActionError("This promotion no longer exists.");
      } else {
        const r = await db.insert(promotions).values(values).returning({ id: promotions.id });
        promotionId = r[0].id;
      }
      // Keep the hand-picked product list in step with the form (eligibility).
      await db.delete(promotionProducts).where(eq(promotionProducts.promotionId, promotionId!));
      if (v.scope === "products" && v.productIds.length) {
        await db.insert(promotionProducts).values(v.productIds.map((productId) => ({ promotionId: promotionId!, productId })));
      }
      updateTag(CATALOG_TAG);
      refresh();
      return { ok: true, message: v.id ? "Promotion saved." : "Promotion added." };
    },
  );
}

export async function deletePromotion(input: unknown) {
  return adminAction("settings:write", z.object({ id: z.uuid() }), input, async ({ id }) => {
    await getDb().delete(promotions).where(eq(promotions.id, id));
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, message: "Promotion deleted." };
  });
}

// -------------------------------------------------------- category photos

/** The photo on a category's tile (homepage "Shop by category") and its page. "" removes it. */
export async function saveDepartmentPhoto(input: unknown) {
  return adminAction(
    "settings:write",
    z.object({
      slug: z.enum(DEPARTMENT_SLUGS),
      imagePublicId: z.string().max(200),
      imageAlt: optionalText(150),
    }),
    input,
    async (v) => {
      const db = getDb();
      const current = await db.query.departmentMedia.findFirst({ where: (m, { eq }) => eq(m.slug, v.slug) });
      const publicId = await checkedBannerPhoto(v.imagePublicId, current?.imagePublicId);
      if (!publicId) {
        await db.delete(departmentMedia).where(eq(departmentMedia.slug, v.slug));
      } else {
        await db
          .insert(departmentMedia)
          .values({ slug: v.slug, imagePublicId: publicId, imageAlt: v.imageAlt })
          .onConflictDoUpdate({ target: departmentMedia.slug, set: { imagePublicId: publicId, imageAlt: v.imageAlt, updatedAt: new Date() } });
      }
      updateTag(CATALOG_TAG);
      refresh();
      return { ok: true, message: publicId ? "Category photo saved." : "Category photo removed. The tile shows a product photo instead." };
    },
  );
}
