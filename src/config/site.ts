/**
 * Business identity for Coral Technologies.
 *
 * This is the fallback used before the database exists. Once the admin
 * dashboard is built, contact details will be editable in `store_settings`
 * and this file will only provide defaults.
 */
export const siteConfig = {
  name: "Coral Technologies",
  tagline: "Dealers in Dell, HP and Lenovo laptops",
  description:
    "Laptops, desktop computers, accessories, repairs and warranty support from Coral Technologies, Mithoo Business Centre.",
  location: {
    building: "Mithoo Business Centre",
    floor: "Second Floor",
    shop: "Shop S17",
  },
  phone: {
    display: "0714 596 891",
    tel: "+254714596891",
  },
  /** International format, digits only, as required by wa.me links. */
  whatsappNumber: "254714596891",
  /** Default only; the live value is store_settings.delivery_fee_kes. */
  deliveryFeeKes: 550,
  brands: ["Dell", "HP", "Lenovo"] as const,
  services: [
    "Laptop sales",
    "Desktop computers",
    "Computer accessories",
    "Laptop repairs",
    "Maintenance",
    "Warranty support",
  ] as const,
} as const;

export type SiteConfig = typeof siteConfig;
