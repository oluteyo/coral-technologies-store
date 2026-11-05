import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { siteConfig } from "@/config/site";
import { getDb } from "@/lib/db";

export type StoreSettings = {
  storeName: string;
  tagline: string;
  phoneDisplay: string;
  phoneE164: string;
  whatsappNumber: string;
  email: string | null;
  addressLine: string;
  announcement: string | null;
  /** Flat delivery charge; collection is free. */
  deliveryFeeKes: number;
};

/** Cache tag the admin dashboard will revalidate after editing settings. */
export const STORE_SETTINGS_TAG = "store-settings";

const fallback: StoreSettings = {
  storeName: siteConfig.name,
  tagline: siteConfig.tagline,
  phoneDisplay: siteConfig.phone.display,
  phoneE164: siteConfig.phone.tel,
  whatsappNumber: siteConfig.whatsappNumber,
  email: null,
  addressLine: `${siteConfig.location.building}, ${siteConfig.location.floor}, ${siteConfig.location.shop}`,
  announcement: null,
  deliveryFeeKes: siteConfig.deliveryFeeKes,
};

/**
 * Shop contact details from the `store_settings` table.
 *
 * Cached, because every page shows them. If the database cannot be reached
 * (for example a local build without credentials), the defaults from
 * `siteConfig` are used so the site still renders correct contact details.
 */
export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag(STORE_SETTINGS_TAG);
  cacheLife("hours");

  try {
    const row = await getDb().query.storeSettings.findFirst();
    if (!row) return fallback;

    const address = [row.addressBuilding, row.addressFloor, row.addressShop]
      .filter(Boolean)
      .join(", ");

    return {
      storeName: row.storeName,
      tagline: row.tagline ?? fallback.tagline,
      phoneDisplay: row.phoneDisplay,
      phoneE164: row.phoneE164,
      whatsappNumber: row.whatsappNumber,
      email: row.email,
      addressLine: address || fallback.addressLine,
      announcement: row.announcement,
      deliveryFeeKes: row.deliveryFeeKes,
    };
  } catch (error) {
    console.error("[store-settings] falling back to defaults", error);
    return fallback;
  }
}
