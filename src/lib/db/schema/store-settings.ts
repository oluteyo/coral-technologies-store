import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * One row of shop-wide settings that the admin can edit without touching code
 * (contact details, announcement bar text, low-stock threshold).
 *
 * The `singleton` column is always TRUE and UNIQUE, so the database itself
 * refuses a second row.
 */
export const storeSettings = pgTable(
  "store_settings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    singleton: boolean("singleton").notNull().default(true).unique(),
    storeName: text("store_name").notNull(),
    tagline: text("tagline"),
    phoneDisplay: text("phone_display").notNull(),
    phoneE164: text("phone_e164").notNull(),
    whatsappNumber: text("whatsapp_number").notNull(),
    email: text("email"),
    addressBuilding: text("address_building"),
    addressFloor: text("address_floor"),
    addressShop: text("address_shop"),
    announcement: text("announcement"),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(3),
    /** Flat delivery charge in whole KES. Collection from the shop is free. */
    deliveryFeeKes: integer("delivery_fee_kes").notNull().default(550),
    /**
     * Homepage hero (Admin → Website). Empty values fall back to the
     * built-in wording, so the homepage never shows a blank banner.
     */
    heroTitle: text("hero_title"),
    heroText: text("hero_text"),
    heroImagePublicId: text("hero_image_public_id"),
    heroImageAlt: text("hero_image_alt"),
    heroPrimaryLabel: text("hero_primary_label"),
    heroPrimaryHref: text("hero_primary_href"),
    heroSecondaryLabel: text("hero_secondary_label"),
    heroSecondaryHref: text("hero_secondary_href"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check("store_settings_singleton_true", sql`${table.singleton}`),
    check(
      "store_settings_whatsapp_digits",
      sql`${table.whatsappNumber} ~ '^[0-9]{10,15}$'`,
    ),
    check(
      "store_settings_low_stock_non_negative",
      sql`${table.lowStockThreshold} >= 0`,
    ),
    check(
      "store_settings_hero_links_internal",
      sql`coalesce(${table.heroPrimaryHref}, '/') ~ '^/([^/\\\\]|$)' AND coalesce(${table.heroSecondaryHref}, '/') ~ '^/([^/\\\\]|$)'`,
    ),
    check(
      "store_settings_delivery_fee_non_negative",
      sql`${table.deliveryFeeKes} >= 0`,
    ),
  ],
);
