import type { CategoryKind } from "@/lib/catalog/kinds";

/**
 * The eight shopping departments. Everything customers browse — the header
 * menus, the homepage tiles, the department pages and the footer — comes
 * from this list, so the shop always shows exactly these eight.
 *
 * A department collects every active category of its kind(s): Laptops shows
 * both "Business laptops" and "Gaming laptops", Accessories shows computer
 * and phone accessories. Subcategories are saved views of a department,
 * matched against real product data (category, brand, or a detail chosen in
 * Admin → Products), so they never list anything that isn't there.
 */

/** One way a product can belong to a subcategory. A product matches if any rule matches. */
export type SubRule =
  | { category: string[] }
  | { brand: string[] }
  /** Anything except these brands ("Other smartphones"). */
  | { notBrand: string[] }
  /** A detail from the admin form equals one of the values (or, for lists, includes one). */
  | { attr: string; values: (string | boolean)[] }
  /** A detail's text matches a pattern (case-insensitive regular expression). */
  | { attr: string; pattern: string }
  /** The product name matches a pattern (case-insensitive regular expression). */
  | { name: string };

export type Subcategory = {
  /** Web address: /<department>/<slug>. */
  slug: string;
  name: string;
  /** One line under the name on the department page. */
  blurb: string;
  rules: SubRule[];
  /** For a one-brand section: the brand as customers say it ("Apple iPhone"), for empty-section messages. */
  brand?: string;
};

/** A filter group on a department page, in the order shown. */
export type FacetDef =
  | "brand"
  | "price"
  | "processor"
  | "gen"
  | "ram"
  | "storage"
  | "storageType"
  | "feature"
  | "condition"
  | "warranty"
  | "battery"
  /** A detail from the admin form (src/lib/catalog/specs.ts), e.g. refresh rate. */
  | { attr: string; label: string; unit?: string };

export type PriceRange = { label: string; min?: number; max?: number };

export type Department = {
  slug: DepartmentSlug;
  /** Menu and tile name. */
  name: string;
  /** Short name for tight spaces (mobile chips, breadcrumbs). */
  short: string;
  /** Page heading, e.g. "Find your next laptop". */
  title: string;
  /** Page introduction and meta description. */
  description: string;
  /** One line for tiles and menus. */
  blurb: string;
  /** What one item is called: "laptop", "smartphone". */
  noun: string;
  kinds: CategoryKind[];
  subcategories: Subcategory[];
  facets: FacetDef[];
  priceRanges: PriceRange[];
  /** Brands shown in the menu and on the page, by product "Brand" value in lower case. */
  brands: { match: string; name: string }[];
};

export const DEPARTMENT_SLUGS = [
  "laptops",
  "smartphones",
  "accessories",
  "tvs",
  "monitors",
  "desktops",
  "all-in-one",
  "sound-bars",
] as const;
export type DepartmentSlug = (typeof DEPARTMENT_SLUGS)[number];

const computerRanges: PriceRange[] = [
  { label: "Under 25,000", max: 24_999 },
  { label: "25,000 – 45,000", min: 25_000, max: 44_999 },
  { label: "45,000 – 70,000", min: 45_000, max: 69_999 },
  { label: "70,000 – 120,000", min: 70_000, max: 119_999 },
  { label: "Over 120,000", min: 120_000 },
];

const phoneRanges: PriceRange[] = [
  { label: "Under 15,000", max: 14_999 },
  { label: "15,000 – 30,000", min: 15_000, max: 29_999 },
  { label: "30,000 – 60,000", min: 30_000, max: 59_999 },
  { label: "60,000 – 100,000", min: 60_000, max: 99_999 },
  { label: "Over 100,000", min: 100_000 },
];

const screenRanges: PriceRange[] = [
  { label: "Under 20,000", max: 19_999 },
  { label: "20,000 – 40,000", min: 20_000, max: 39_999 },
  { label: "40,000 – 80,000", min: 40_000, max: 79_999 },
  { label: "80,000 – 150,000", min: 80_000, max: 149_999 },
  { label: "Over 150,000", min: 150_000 },
];

const smallRanges: PriceRange[] = [
  { label: "Under 1,000", max: 999 },
  { label: "1,000 – 3,000", min: 1_000, max: 2_999 },
  { label: "3,000 – 7,000", min: 3_000, max: 6_999 },
  { label: "7,000 – 15,000", min: 7_000, max: 14_999 },
  { label: "Over 15,000", min: 15_000 },
];

const brandRule = (...brand: string[]): SubRule[] => [{ brand }];

export const departments: Department[] = [
  {
    slug: "laptops",
    name: "Laptops",
    short: "Laptops",
    title: "Find your next laptop",
    description:
      "Business, gaming and everyday laptops from Dell, HP, Lenovo, Apple, ASUS, Acer and MSI, with the processor, generation, RAM, storage and graphics listed for every machine.",
    blurb: "Business, gaming and everyday machines",
    noun: "laptop",
    kinds: ["laptop"],
    subcategories: [
      { slug: "business", name: "Business laptops", blurb: "Built for office work and travel", rules: [{ category: ["business-laptops"] }, { attr: "useType", values: ["Business"] }] },
      { slug: "gaming", name: "Gaming laptops", blurb: "Dedicated graphics, fast screens", rules: [{ category: ["gaming-laptops"] }, { attr: "useType", values: ["Gaming"] }] },
      { slug: "workstations", name: "Workstations", blurb: "For design, CAD and video work", rules: [{ attr: "useType", values: ["Workstation"] }, { name: "zbook|precision|thinkpad p[0-9]|workstation" }] },
      { slug: "ultrabooks", name: "Ultrabooks", blurb: "Thin, light and long-lasting", rules: [{ attr: "useType", values: ["Ultrabook"] }] },
      { slug: "macbooks", name: "MacBooks", brand: "Apple MacBook", blurb: "MacBook Air and MacBook Pro", rules: [{ brand: ["apple"] }] },
      { slug: "student", name: "Student laptops", blurb: "Dependable picks for school and college", rules: [{ attr: "useType", values: ["Student"] }] },
      { slug: "2-in-1", name: "2-in-1 laptops", blurb: "Fold into a tablet, touchscreen", rules: [{ attr: "convertible", values: [true] }, { attr: "useType", values: ["2-in-1"] }] },
    ],
    facets: [
      "brand",
      "price",
      { attr: "processorBrand", label: "Processor brand" },
      "processor",
      "gen",
      "ram",
      "storage",
      { attr: "graphicsType", label: "Graphics" },
      { attr: "vramGb", label: "Graphics memory (VRAM)", unit: " GB" },
      { attr: "screenSize", label: "Display size", unit: '"' },
      { attr: "refreshRate", label: "Refresh rate" },
      "storageType",
      "feature",
      "condition",
      "warranty",
    ],
    priceRanges: computerRanges,
    brands: [
      { match: "dell", name: "Dell" },
      { match: "hp", name: "HP" },
      { match: "lenovo", name: "Lenovo" },
      { match: "asus", name: "ASUS" },
      { match: "acer", name: "Acer" },
      { match: "msi", name: "MSI" },
      { match: "apple", name: "Apple" },
    ],
  },
  {
    slug: "smartphones",
    name: "Smartphones",
    short: "Phones",
    title: "Find your next smartphone",
    description:
      "iPhones, Samsung Galaxy, Google Pixel, Tecno, Infinix, Xiaomi and Oppo smartphones, with storage, RAM, colour and battery health listed where it applies.",
    blurb: "iPhone, Galaxy, Pixel and more",
    noun: "smartphone",
    kinds: ["phone"],
    subcategories: [
      { slug: "iphone", name: "Apple iPhones", brand: "Apple iPhone", blurb: "iPhone models", rules: brandRule("apple") },
      { slug: "samsung-galaxy", name: "Samsung Galaxy", brand: "Samsung", blurb: "Galaxy S, A and Z series", rules: brandRule("samsung") },
      { slug: "google-pixel", name: "Google Pixel", brand: "Google Pixel", blurb: "Pixel phones", rules: brandRule("google") },
      { slug: "tecno", name: "Tecno", brand: "Tecno", blurb: "Spark, Camon and Phantom", rules: brandRule("tecno") },
      { slug: "infinix", name: "Infinix", brand: "Infinix", blurb: "Hot, Note and Zero", rules: brandRule("infinix") },
      { slug: "xiaomi", name: "Xiaomi and Redmi", brand: "Xiaomi", blurb: "Redmi, Redmi Note and Xiaomi", rules: brandRule("xiaomi", "redmi", "poco") },
      { slug: "oppo", name: "Oppo", brand: "Oppo", blurb: "A, Reno and Find series", rules: brandRule("oppo") },
      {
        slug: "other",
        name: "Other smartphones",
        blurb: "Itel, Vivo, Realme, Nokia and more",
        rules: [{ notBrand: ["apple", "samsung", "google", "tecno", "infinix", "xiaomi", "redmi", "poco", "oppo"] }],
      },
    ],
    facets: [
      "brand",
      { attr: "model", label: "Model" },
      "price",
      "storage",
      "ram",
      { attr: "screenSize", label: "Screen size", unit: '"' },
      { attr: "network", label: "Network" },
      { attr: "sim", label: "SIM" },
      "battery",
      "condition",
      { attr: "colour", label: "Colour" },
      "warranty",
    ],
    priceRanges: phoneRanges,
    brands: [
      { match: "apple", name: "Apple" },
      { match: "samsung", name: "Samsung" },
      { match: "google", name: "Google" },
      { match: "tecno", name: "Tecno" },
      { match: "infinix", name: "Infinix" },
      { match: "xiaomi", name: "Xiaomi" },
      { match: "oppo", name: "Oppo" },
    ],
  },
  {
    slug: "accessories",
    name: "Accessories",
    short: "Accessories",
    title: "Accessories for every device",
    description:
      "Laptop and phone chargers, power banks, keyboards, mice, headphones, bags, USB hubs, storage, cables, adapters and stands.",
    blurb: "Chargers, audio, bags, storage and more",
    noun: "accessory",
    kinds: ["accessory"],
    subcategories: [
      { slug: "laptop-chargers", name: "Laptop chargers", blurb: "Original and compatible chargers", rules: [{ attr: "accessoryType", values: ["Laptop charger"] }, { attr: "accessoryType", pattern: "^charger$" }] },
      { slug: "phone-chargers", name: "Phone chargers", blurb: "Fast chargers and wireless pads", rules: [{ attr: "accessoryType", values: ["Phone charger", "Wireless charger"] }] },
      { slug: "power-banks", name: "Power banks", blurb: "Charge on the move", rules: [{ attr: "accessoryType", values: ["Power bank"] }] },
      { slug: "keyboards", name: "Keyboards", blurb: "Wired and wireless", rules: [{ attr: "accessoryType", values: ["Keyboard", "Keyboard and mouse set"] }] },
      { slug: "mice", name: "Mice", blurb: "Wired, wireless and gaming", rules: [{ attr: "accessoryType", values: ["Mouse", "Keyboard and mouse set"] }] },
      { slug: "headphones", name: "Headphones", blurb: "Over-ear and on-ear", rules: [{ attr: "accessoryType", values: ["Headphones", "Headset"] }] },
      { slug: "earphones", name: "Earphones", blurb: "Earbuds and in-ear", rules: [{ attr: "accessoryType", values: ["Earphones", "Earbuds"] }] },
      { slug: "laptop-bags", name: "Laptop bags", blurb: "Backpacks, sleeves and cases", rules: [{ attr: "accessoryType", values: ["Laptop bag"] }] },
      { slug: "usb-hubs", name: "USB hubs and docks", blurb: "More ports for your laptop", rules: [{ attr: "accessoryType", values: ["USB hub", "Docking station"] }] },
      { slug: "storage", name: "Storage devices", blurb: "Flash drives, SSDs, hard drives, cards", rules: [{ attr: "accessoryType", values: ["Flash drive", "External hard drive", "External SSD", "SSD", "Memory card"] }] },
      { slug: "cables", name: "Cables", blurb: "USB-C, Lightning, HDMI and more", rules: [{ attr: "accessoryType", values: ["Cable"] }] },
      { slug: "adapters", name: "Adapters", blurb: "Converters and dongles", rules: [{ attr: "accessoryType", values: ["Adapter"] }] },
      { slug: "laptop-stands", name: "Laptop stands", blurb: "Raise your screen", rules: [{ attr: "accessoryType", values: ["Laptop stand", "Cooling pad"] }] },
      {
        slug: "other",
        name: "Other accessories",
        blurb: "Everything else for computers and phones",
        rules: [
          {
            attr: "accessoryType",
            pattern:
              "^(laptop battery|speaker|phone case|screen protector|webcam|smartwatch|ram module|other)$",
          },
        ],
      },
    ],
    facets: [
      { attr: "accessoryType", label: "Accessory type" },
      "brand",
      { attr: "compatibility", label: "Works with" },
      { attr: "connection", label: "Connection" },
      "price",
      "condition",
    ],
    priceRanges: smallRanges,
    brands: [
      { match: "hp", name: "HP" },
      { match: "dell", name: "Dell" },
      { match: "lenovo", name: "Lenovo" },
      { match: "apple", name: "Apple" },
      { match: "samsung", name: "Samsung" },
      { match: "logitech", name: "Logitech" },
      { match: "oraimo", name: "Oraimo" },
      { match: "anker", name: "Anker" },
    ],
  },
  {
    slug: "tvs",
    name: "TVs",
    short: "TVs",
    title: "Find the right TV",
    description:
      "Smart, Android, QLED, OLED and LED TVs from Samsung, LG, Hisense, TCL, Sony and more, with screen size, resolution and display technology on every listing.",
    blurb: "Smart, QLED, OLED and LED",
    noun: "TV",
    kinds: ["tv"],
    subcategories: [
      { slug: "smart", name: "Smart TVs", blurb: "Apps and streaming built in", rules: [{ attr: "smart", values: [true] }] },
      { slug: "android", name: "Android TVs", blurb: "Android TV and Google TV", rules: [{ attr: "smartPlatform", values: ["Android TV", "Google TV"] }] },
      { slug: "qled", name: "QLED TVs", blurb: "Bright, vivid colour", rules: [{ attr: "panelType", values: ["QLED", "Neo QLED / Mini-LED"] }] },
      { slug: "oled", name: "OLED TVs", blurb: "Deep blacks, wide viewing angles", rules: [{ attr: "panelType", values: ["OLED"] }] },
      { slug: "led", name: "LED TVs", blurb: "Everyday value", rules: [{ attr: "panelType", values: ["LED", "NanoCell"] }] },
    ],
    facets: [
      "brand",
      { attr: "screenSize", label: "Screen size", unit: '"' },
      { attr: "resolution", label: "Resolution" },
      { attr: "panelType", label: "Display technology" },
      { attr: "smart", label: "Smart TV" },
      { attr: "smartPlatform", label: "Smart system" },
      "price",
      "condition",
    ],
    priceRanges: screenRanges,
    brands: [
      { match: "samsung", name: "Samsung" },
      { match: "lg", name: "LG" },
      { match: "hisense", name: "Hisense" },
      { match: "tcl", name: "TCL" },
      { match: "sony", name: "Sony" },
      { match: "vitron", name: "Vitron" },
    ],
  },
  {
    slug: "monitors",
    name: "Monitors",
    short: "Monitors",
    title: "Find your next monitor",
    description:
      "Gaming, business, professional, ultrawide and 4K monitors from Dell, HP, Lenovo, Samsung, LG and more.",
    blurb: "Office, gaming, ultrawide and 4K",
    noun: "monitor",
    kinds: ["monitor"],
    subcategories: [
      { slug: "gaming", name: "Gaming monitors", blurb: "High refresh rates", rules: [{ attr: "monitorUse", values: ["Gaming"] }, { attr: "refreshRate", values: ["144Hz", "165Hz", "240Hz"] }] },
      { slug: "business", name: "Business monitors", blurb: "For the office and home office", rules: [{ attr: "monitorUse", values: ["Business"] }] },
      { slug: "professional", name: "Professional monitors", blurb: "Colour-accurate for creative work", rules: [{ attr: "monitorUse", values: ["Professional"] }] },
      { slug: "ultrawide", name: "Ultrawide monitors", blurb: "21:9 and wider", rules: [{ attr: "aspectRatio", values: ["21:9 ultrawide", "32:9 super ultrawide"] }] },
      { slug: "4k", name: "4K monitors", blurb: "Sharp, high-resolution screens", rules: [{ attr: "resolution", values: ["4K"] }] },
    ],
    facets: [
      "brand",
      { attr: "screenSize", label: "Screen size", unit: '"' },
      { attr: "resolution", label: "Resolution" },
      { attr: "refreshRate", label: "Refresh rate" },
      { attr: "panelType", label: "Panel type" },
      { attr: "ports", label: "Connectivity" },
      "price",
      "condition",
    ],
    priceRanges: screenRanges,
    brands: [
      { match: "dell", name: "Dell" },
      { match: "hp", name: "HP" },
      { match: "lenovo", name: "Lenovo" },
      { match: "samsung", name: "Samsung" },
      { match: "lg", name: "LG" },
      { match: "asus", name: "ASUS" },
    ],
  },
  {
    slug: "desktops",
    name: "Desktop computers",
    short: "Desktops",
    title: "Find your next desktop",
    description:
      "Gaming, business and workstation desktops, plus custom-built computers, with processor, RAM, storage and graphics listed for each one.",
    blurb: "Towers, small-form-factor and custom builds",
    noun: "desktop",
    kinds: ["desktop"],
    subcategories: [
      { slug: "gaming", name: "Gaming desktops", blurb: "Dedicated graphics cards", rules: [{ attr: "desktopUse", values: ["Gaming"] }] },
      { slug: "business", name: "Business desktops", blurb: "For offices, schools and shops", rules: [{ attr: "desktopUse", values: ["Business"] }] },
      { slug: "workstations", name: "Workstations", blurb: "For heavy design and engineering work", rules: [{ attr: "desktopUse", values: ["Workstation"] }, { attr: "formFactor", values: ["Workstation"] }] },
      { slug: "custom", name: "Custom desktop computers", blurb: "Built to your specification", rules: [{ attr: "desktopUse", values: ["Custom build"] }] },
    ],
    facets: [
      "brand",
      "processor",
      "gen",
      "ram",
      "storage",
      { attr: "graphicsType", label: "Graphics" },
      { attr: "formFactor", label: "Form factor" },
      "price",
      "condition",
    ],
    priceRanges: computerRanges,
    brands: [
      { match: "hp", name: "HP" },
      { match: "dell", name: "Dell" },
      { match: "lenovo", name: "Lenovo" },
      { match: "asus", name: "ASUS" },
      { match: "acer", name: "Acer" },
    ],
  },
  {
    slug: "all-in-one",
    name: "All-in-One computers",
    short: "All-in-One",
    title: "All-in-One computers",
    description:
      "HP, Dell, Lenovo and Apple iMac all-in-one computers: the screen and computer in one, with fewer cables on your desk.",
    blurb: "Screen and computer in one",
    noun: "all-in-one",
    kinds: ["aio"],
    subcategories: [
      { slug: "hp", name: "HP All-in-One", brand: "HP", blurb: "HP ProOne and Pavilion", rules: brandRule("hp") },
      { slug: "dell", name: "Dell All-in-One", brand: "Dell", blurb: "Dell OptiPlex and Inspiron", rules: brandRule("dell") },
      { slug: "lenovo", name: "Lenovo All-in-One", brand: "Lenovo", blurb: "ThinkCentre and IdeaCentre", rules: brandRule("lenovo") },
      { slug: "imac", name: "Apple iMac", brand: "Apple iMac", blurb: "iMac models", rules: brandRule("apple") },
      { slug: "other", name: "Other All-in-One computers", blurb: "ASUS, Acer and more", rules: [{ notBrand: ["hp", "dell", "lenovo", "apple"] }] },
    ],
    facets: [
      "brand",
      { attr: "screenSize", label: "Screen size", unit: '"' },
      "processor",
      "ram",
      "storage",
      { attr: "graphicsType", label: "Graphics" },
      "price",
      "condition",
    ],
    priceRanges: computerRanges,
    brands: [
      { match: "hp", name: "HP" },
      { match: "dell", name: "Dell" },
      { match: "lenovo", name: "Lenovo" },
      { match: "apple", name: "Apple" },
    ],
  },
  {
    slug: "sound-bars",
    name: "Sound bars",
    short: "Sound bars",
    title: "Sound bars for better TV sound",
    description: "Samsung, LG, Sony and JBL sound bars, with channels, power, connections and subwoofer listed for each one.",
    blurb: "Fuller sound for your TV",
    noun: "sound bar",
    kinds: ["audio"],
    subcategories: [
      { slug: "samsung", name: "Samsung sound bars", brand: "Samsung", blurb: "Samsung", rules: brandRule("samsung") },
      { slug: "lg", name: "LG sound bars", brand: "LG", blurb: "LG", rules: brandRule("lg") },
      { slug: "sony", name: "Sony sound bars", brand: "Sony", blurb: "Sony", rules: brandRule("sony") },
      { slug: "jbl", name: "JBL sound bars", brand: "JBL", blurb: "JBL", rules: brandRule("jbl") },
      { slug: "other", name: "Other sound bars", blurb: "Hisense, TCL, Vitron and more", rules: [{ notBrand: ["samsung", "lg", "sony", "jbl"] }] },
    ],
    facets: [
      "brand",
      { attr: "channels", label: "Channels" },
      { attr: "totalPowerW", label: "Power output", unit: " W" },
      { attr: "connectivity", label: "Connectivity" },
      { attr: "subwoofer", label: "Subwoofer" },
      "price",
      "condition",
    ],
    priceRanges: screenRanges,
    brands: [
      { match: "samsung", name: "Samsung" },
      { match: "lg", name: "LG" },
      { match: "sony", name: "Sony" },
      { match: "jbl", name: "JBL" },
    ],
  },
];

export const departmentHref = (slug: DepartmentSlug, sub?: string) => (sub ? `/${slug}/${sub}` : `/${slug}`);

export function findDepartment(slug: string): Department | undefined {
  return departments.find((d) => d.slug === slug);
}

/** The department a kind of product belongs to (tablets, networking and "other" belong to none). */
export function departmentForKind(kind: CategoryKind | undefined): Department | undefined {
  return kind ? departments.find((d) => d.kinds.includes(kind)) : undefined;
}

/** Kinds the shop sells. Admins can only create categories of these kinds. */
export const SHOP_KINDS: CategoryKind[] = departments.flatMap((d) => d.kinds);

/**
 * Where a category's products are browsed: its department, or the section
 * that is exactly that category (Business laptops → /laptops/business).
 * Hidden kinds (tablets, networking, other) go to the whole shop.
 */
export function categoryPath(kind: CategoryKind, slug: string): string {
  const d = departmentForKind(kind);
  if (!d) return "/shop";
  const sub = d.subcategories.find((s) => s.rules.some((r) => "category" in r && r.category.includes(slug)));
  return departmentHref(d.slug, sub?.slug);
}
