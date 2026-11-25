/**
 * Specification forms, one per kind of category.
 *
 * This file is the single place that says which details a laptop, phone,
 * monitor… has, what the dropdown choices are, how each detail is checked,
 * and how it is shown on the product page. The admin form, the save action
 * and the shop all read it, so adding a field here adds it everywhere.
 *
 * Each field is stored either in one of the product's own columns (brand,
 * RAM, storage… which the filters use) or in its `attributes` (everything
 * else: generation, series, battery health, refresh rate…).
 *
 * Nothing here runs on the server only or the client only, so it can be
 * imported anywhere.
 */
import { z } from "zod";
import type { CategoryKind } from "./kinds";

export type { CategoryKind };

/** Product columns a field may write to. */
export type CoreColumn =
  | "brand"
  | "model"
  | "processor"
  | "ramGb"
  | "storageGb"
  | "storageType"
  | "graphics"
  | "operatingSystem";

export type AttributeValue = string | number | boolean | string[];
export type Attributes = Record<string, AttributeValue>;

type Option = string | { value: string; label: string };

type Base = {
  /** Attribute key, or the column name for core fields. */
  key: string;
  label: string;
  /** Write to a product column instead of `attributes`. */
  column?: CoreColumn;
  hint?: string;
  placeholder?: string;
  /** Wider field on the form. */
  wide?: boolean;
};

export type SpecField =
  /** Dropdown. `custom` adds "Other…" with a text box for uncommon values. */
  | (Base & { type: "select"; options: Option[]; custom?: boolean; numeric?: boolean })
  /** Options that depend on another field, e.g. processor family by processor brand. */
  | (Base & { type: "dependent"; on: string; options: Record<string, Option[]>; custom?: boolean })
  /** Searchable list: type to filter suggestions, or enter anything new. */
  | (Base & { type: "search"; suggestions: string[] | { on: string; map: Record<string, string[]> } })
  | (Base & { type: "number"; min: number; max: number; unit?: string })
  | (Base & { type: "text"; max?: number })
  /** Yes / No (or not stated). */
  | (Base & { type: "yesno" })
  /** Tick several. */
  | (Base & { type: "multi"; options: string[] });

export type SpecSection = { title: string; fields: SpecField[] };

export type KindDef = {
  kind: CategoryKind;
  /** What the admin is adding: "laptop", "phone"… */
  noun: string;
  sections: SpecSection[];
  /** Brand dropdown choices ("Other…" is always offered). */
  brands: string[];
  namePlaceholder: string;
  /** Builds a suggested listing name from the filled-in fields. */
  suggestName: (v: FieldReader) => string;
};

export type FieldReader = (key: string) => string;

// ---------------------------------------------------------------------------
// Shared choices
// ---------------------------------------------------------------------------

const gb = (n: number) => (n >= 1024 ? `${n / 1024} TB` : `${n} GB`);
const sizes = (list: number[]) => list.map((n) => ({ value: String(n), label: gb(n) }));

export const GENERATIONS = ["6", "7", "8", "9", "10", "11", "12", "13", "14", "15"];
const ordinal = (n: string) => {
  const v = Number(n);
  const s = v % 100 >= 11 && v % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[v % 10] ?? "th";
  return `${n}${s}`;
};
const generationOptions = GENERATIONS.map((g) => ({ value: g, label: `${ordinal(g)} generation` }));

export const PROCESSOR_FAMILIES: Record<string, string[]> = {
  Intel: ["Core i3", "Core i5", "Core i7", "Core i9", "Core Ultra 5", "Core Ultra 7", "Core Ultra 9", "Celeron", "Pentium", "Core m3"],
  AMD: ["Ryzen 3", "Ryzen 5", "Ryzen 7", "Ryzen 9", "Athlon"],
  Apple: ["M1", "M1 Pro", "M1 Max", "M1 Ultra", "M2", "M2 Pro", "M2 Max", "M2 Ultra", "M3", "M3 Pro", "M3 Max", "M3 Ultra", "M4", "M4 Pro", "M4 Max"],
};

const processorFields = (exactPlaceholder: string): SpecField[] => [
  { key: "processorBrand", label: "Processor brand", type: "select", options: ["Intel", "AMD", "Apple"] },
  { key: "processorFamily", label: "Processor", type: "dependent", on: "processorBrand", options: PROCESSOR_FAMILIES, custom: true },
  {
    key: "generation",
    label: "Generation",
    type: "select",
    options: generationOptions,
    custom: true,
    numeric: true,
    hint: "Intel generation, kept separate from the exact model.",
  },
  {
    key: "processor",
    column: "processor",
    label: "Exact processor model (optional)",
    type: "text",
    placeholder: exactPlaceholder,
    hint: "Leave empty to show e.g. “Intel Core i7 (11th Gen)”.",
  },
  { key: "cores", label: "Cores", type: "number", min: 1, max: 64, placeholder: "e.g. 4" },
  { key: "threads", label: "Threads", type: "number", min: 1, max: 128, placeholder: "e.g. 8" },
  { key: "maxClock", label: "Max clock speed", type: "text", max: 20, placeholder: "e.g. 4.8 GHz" },
];

const RAM_TYPES = ["DDR3", "DDR3L", "DDR4", "DDR5", "LPDDR4X", "LPDDR5", "LPDDR5X", "Unified memory"];
/** RAM type, speed, slots and the maximum supported (which is not the RAM installed). */
const ramDetailFields: SpecField[] = [
  { key: "ramType", label: "RAM type", type: "select", options: RAM_TYPES, custom: true },
  { key: "ramSpeed", label: "RAM speed", type: "text", max: 20, placeholder: "e.g. 3200 MHz" },
  { key: "ramSlots", label: "RAM slots", type: "select", options: ["1", "2", "4", "Soldered (not upgradeable)"], custom: true },
  {
    key: "maxRamGb",
    label: "Maximum supported RAM",
    type: "select",
    options: [8, 16, 32, 64, 128].map((n) => ({ value: String(n), label: `${n} GB` })),
    custom: true,
    numeric: true,
    hint: "The most it can take, not what's installed. Leave empty if not sure.",
  },
];

const OS_COMPUTER = ["Windows 11 Pro", "Windows 11 Home", "Windows 10 Pro", "Windows 10 Home", "macOS", "ChromeOS", "Linux", "No operating system"];
const GRAPHICS_TYPES = ["Intel UHD", "Intel Iris Xe", "Intel Arc", "AMD Radeon", "NVIDIA GTX", "NVIDIA RTX", "Apple GPU"];
const VRAM = sizes([2, 4, 6, 8, 12, 16, 24]);
const RESOLUTIONS = ["HD", "Full HD", "2K", "QHD", "4K"];
const REFRESH = ["60Hz", "75Hz", "90Hz", "120Hz", "144Hz", "165Hz", "240Hz"];
const COLOURS = ["Black", "White", "Silver", "Gold", "Blue", "Green", "Purple", "Pink", "Grey", "Red"];

const graphicsFields: SpecField[] = [
  { key: "graphicsKind", label: "Integrated or dedicated", type: "select", options: ["Integrated", "Dedicated"] },
  { key: "gpuMaker", label: "GPU maker", type: "select", options: ["Intel", "AMD", "NVIDIA", "Apple"], custom: true },
  { key: "graphicsType", label: "Graphics", type: "select", options: GRAPHICS_TYPES, custom: true },
  { key: "graphics", column: "graphics", label: "Exact GPU model (optional)", type: "text", placeholder: "e.g. NVIDIA GeForce RTX 3050" },
  { key: "vramGb", label: "Graphics memory (VRAM)", type: "select", options: VRAM, numeric: true, hint: "Only for dedicated graphics cards. Not the laptop's RAM." },
  {
    key: "tgpW",
    label: "GPU power (TGP)",
    type: "number",
    min: 5,
    max: 250,
    unit: "W",
    placeholder: "e.g. 95",
    hint: "Only if verified for this exact unit. The same GPU runs at different power in different laptops.",
  },
];

// Storage types: the first three are the ones asked for; the rest keep older listings editable.
export const STORAGE_TYPE_OPTIONS = ["NVMe SSD", "SATA SSD", "HDD", "SSD", "SSD + HDD", "eMMC"];

// ---------------------------------------------------------------------------
// Laptops
// ---------------------------------------------------------------------------

export const LAPTOP_SERIES: Record<string, string[]> = {
  HP: ["EliteBook", "ProBook", "Pavilion", "ZBook", "Envy", "Spectre", "Victus", "Omen", "Elite Dragonfly", "Chromebook"],
  Dell: ["Latitude", "Precision", "Inspiron", "XPS", "Vostro", "Alienware", "G series"],
  Lenovo: ["ThinkPad", "IdeaPad", "Legion", "Yoga", "ThinkBook", "LOQ"],
  Apple: ["MacBook Air", "MacBook Pro"],
  ASUS: ["ROG", "TUF", "Vivobook", "Zenbook", "ExpertBook"],
  Acer: ["Aspire", "Swift", "Nitro", "Predator", "TravelMate"],
  MSI: ["Katana", "Modern", "Prestige", "Raider", "Stealth", "Thin GF63"],
  Microsoft: ["Surface Laptop", "Surface Pro", "Surface Book", "Surface Go"],
  Gigabyte: ["Aorus", "G5", "Aero"],
};

const laptop: KindDef = {
  kind: "laptop",
  noun: "laptop",
  brands: ["HP", "Dell", "Lenovo", "ASUS", "Acer", "MSI", "Apple", "Microsoft", "Gigabyte"],
  namePlaceholder: "e.g. HP EliteBook 840 G8",
  sections: [
    {
      title: "Model",
      fields: [
        { key: "series", label: "Series", type: "search", suggestions: { on: "brand", map: LAPTOP_SERIES }, placeholder: "e.g. EliteBook" },
        { key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. 840 G8" },
        {
          key: "useType",
          label: "Good for",
          type: "multi",
          options: ["Business", "Gaming", "Workstation", "Ultrabook", "Student", "2-in-1"],
          hint: "Tick all that fit. Decides which laptop sections it appears in (e.g. Ultrabooks, Student laptops).",
        },
      ],
    },
    { title: "Processor", fields: processorFields("e.g. Intel Core i7-1185G7") },
    {
      title: "Memory and storage",
      fields: [
        { key: "ramGb", column: "ramGb", label: "RAM", type: "select", options: sizes([4, 8, 16, 32, 64, 128]), custom: true, numeric: true },
        { key: "storageGb", column: "storageGb", label: "Storage", type: "select", options: sizes([128, 256, 512, 1024, 2048, 4096]), custom: true, numeric: true },
        { key: "storageType", column: "storageType", label: "Storage type", type: "select", options: STORAGE_TYPE_OPTIONS, hint: "Choose NVMe only if you've checked; otherwise “SSD”." },
        ...ramDetailFields,
        { key: "storageSlots", label: "Extra storage slots", type: "text", max: 60, placeholder: "e.g. 1 free M.2 slot" },
      ],
    },
    { title: "Graphics", fields: graphicsFields },
    {
      title: "Display",
      fields: [
        { key: "screenSize", label: "Screen size", type: "select", options: ["11.6", "12.5", "13.3", "14", "15.6", "16", "17.3", "18"].map((s) => ({ value: s, label: `${s}"` })), custom: true },
        { key: "resolution", label: "Resolution", type: "select", options: RESOLUTIONS, custom: true },
        { key: "panelType", label: "Panel type", type: "select", options: ["IPS", "TN", "VA", "OLED", "Mini-LED"], custom: true },
        { key: "refreshRate", label: "Refresh rate", type: "select", options: REFRESH, custom: true },
        { key: "touchscreen", label: "Touchscreen", type: "yesno" },
        { key: "convertible", label: "2-in-1 / 360° convertible", type: "yesno" },
      ],
    },
    {
      title: "Other details",
      fields: [
        { key: "keyboardLayout", label: "Keyboard layout", type: "select", options: ["UK", "US"], custom: true },
        { key: "backlitKeyboard", label: "Backlit keyboard", type: "yesno" },
        { key: "operatingSystem", column: "operatingSystem", label: "Operating system", type: "select", options: OS_COMPUTER, custom: true },
        { key: "batteryLife", label: "Battery life", type: "text", placeholder: "e.g. About 6 hours" },
        { key: "batteryCondition", label: "Battery condition", type: "text", max: 80, placeholder: "e.g. Good, holds about 4 hours" },
        { key: "chargerIncluded", label: "Charger included", type: "yesno" },
        { key: "weight", label: "Weight", type: "text", max: 20, placeholder: "e.g. 1.4 kg" },
      ],
    },
  ],
  suggestName: (v) =>
    join([v("brand"), v("series"), v("model")], " ") +
    tail([family(v), v("generation") && `${ordinal(v("generation"))} Gen`, memory(v)]),
};

// ---------------------------------------------------------------------------
// Smartphones
// ---------------------------------------------------------------------------

const iphones = ["11", "12", "13", "14", "15", "16", "17"].flatMap((n) => {
  const base = [`iPhone ${n}`, `iPhone ${n} Pro`, `iPhone ${n} Pro Max`];
  if (n === "12" || n === "13") base.splice(1, 0, `iPhone ${n} mini`);
  if (Number(n) >= 14) base.splice(1, 0, `iPhone ${n} Plus`);
  return base;
});
export const PHONE_MODELS: Record<string, string[]> = {
  Apple: [...iphones, "iPhone XR", "iPhone XS", "iPhone XS Max", "iPhone SE (2nd gen)", "iPhone SE (3rd gen)", "iPhone 16e"],
  Samsung: [
    ...["S21", "S21+", "S21 Ultra", "S22", "S22+", "S22 Ultra", "S23", "S23+", "S23 Ultra", "S24", "S24+", "S24 Ultra", "S25", "S25+", "S25 Ultra"].map((m) => `Galaxy ${m}`),
    ...["A05", "A06", "A15", "A16", "A25", "A26", "A35", "A36", "A55", "A56"].map((m) => `Galaxy ${m}`),
    ...["Z Flip5", "Z Flip6", "Z Fold5", "Z Fold6", "Note 20", "Note 20 Ultra"].map((m) => `Galaxy ${m}`),
  ],
  Google: ["Pixel 6", "Pixel 6 Pro", "Pixel 7", "Pixel 7 Pro", "Pixel 7a", "Pixel 8", "Pixel 8 Pro", "Pixel 8a", "Pixel 9", "Pixel 9 Pro", "Pixel 9 Pro XL"],
  Tecno: ["Camon 20", "Camon 20 Pro", "Camon 30", "Camon 30 Pro", "Spark 10", "Spark 20", "Spark 20 Pro", "Spark 30", "Pova 6", "Phantom X2", "Phantom V Fold", "Phantom V Flip"],
  Infinix: ["Note 30", "Note 40", "Note 40 Pro", "Hot 30", "Hot 40", "Hot 40i", "Hot 50", "Zero 30", "Zero 40", "Smart 8", "GT 20 Pro"],
  Xiaomi: ["Xiaomi 13T", "Xiaomi 14", "Xiaomi 14T", "Poco X6", "Poco F6"],
  Redmi: ["Redmi 13", "Redmi 13C", "Redmi A3", "Redmi Note 12", "Redmi Note 13", "Redmi Note 13 Pro", "Redmi Note 14"],
  Oppo: ["A18", "A38", "A58", "A78", "Reno 11", "Reno 12"],
  Vivo: ["Y03", "Y17s", "Y28", "V29", "V30"],
  OnePlus: ["Nord CE 3", "Nord CE 4", "OnePlus 12"],
  Huawei: ["Nova 11", "Nova 12", "P60 Pro", "Mate 60"],
  Motorola: ["Moto G24", "Moto G54", "Moto G84", "Edge 40"],
  Nokia: ["C32", "G42", "105", "110"],
  Itel: ["A70", "P55", "S24"],
  Realme: ["C53", "C67", "11 Pro", "12 Pro"],
  Honor: ["X7b", "X8b", "Magic 6"],
};

const phone: KindDef = {
  kind: "phone",
  noun: "phone",
  brands: ["Apple", "Samsung", "Google", "Tecno", "Infinix", "Xiaomi", "Redmi", "Oppo", "Vivo", "OnePlus", "Huawei", "Motorola", "Nokia", "Itel", "Realme", "Honor"],
  namePlaceholder: "e.g. iPhone 13 Pro Max 256GB",
  sections: [
    {
      title: "Model",
      fields: [
        {
          key: "model",
          column: "model",
          label: "Model",
          type: "search",
          suggestions: { on: "brand", map: PHONE_MODELS },
          placeholder: "Start typing, e.g. iPhone 13 Pro Max",
          hint: "Pick from the list or type a new model.",
          wide: true,
        },
      ],
    },
    {
      title: "Chipset",
      fields: [
        { key: "chipsetMaker", label: "Chipset maker", type: "select", options: ["Apple", "Qualcomm Snapdragon", "MediaTek", "Samsung Exynos", "Google Tensor", "Unisoc", "HiSilicon Kirin"], custom: true },
        { key: "processor", column: "processor", label: "Chipset model (optional)", type: "text", placeholder: "e.g. A15 Bionic, Helio G99" },
        { key: "cpuDetails", label: "Processor details", type: "text", max: 80, placeholder: "e.g. Octa-core, up to 2.2 GHz" },
      ],
    },
    {
      title: "Memory and storage",
      fields: [
        { key: "storageGb", column: "storageGb", label: "Storage", type: "select", options: sizes([64, 128, 256, 512, 1024, 2048]), custom: true, numeric: true },
        { key: "ramGb", column: "ramGb", label: "RAM", type: "select", options: sizes([2, 3, 4, 6, 8, 12, 16, 24]), custom: true, numeric: true },
        { key: "expandableStorage", label: "Memory card slot", type: "select", options: ["No", "microSD up to 256 GB", "microSD up to 512 GB", "microSD up to 1 TB"], custom: true },
      ],
    },
    {
      title: "Display",
      fields: [
        { key: "screenSize", label: "Display size (inches)", type: "text", placeholder: "e.g. 6.7" },
        { key: "resolution", label: "Resolution", type: "text", max: 40, placeholder: "e.g. 1080 × 2400" },
        { key: "displayTech", label: "Display type", type: "select", options: ["AMOLED", "Super AMOLED", "OLED", "Super Retina XDR", "Liquid Retina (LCD)", "IPS LCD", "LCD"], custom: true },
        { key: "refreshRate", label: "Refresh rate", type: "select", options: ["60Hz", "90Hz", "120Hz", "144Hz"], custom: true },
      ],
    },
    {
      title: "Camera",
      fields: [
        { key: "mainCamera", label: "Main camera", type: "text", placeholder: "e.g. 12 MP + 12 MP + 12 MP" },
        { key: "frontCamera", label: "Front camera", type: "text", placeholder: "e.g. 12 MP" },
        { key: "videoRecording", label: "Video recording", type: "text", max: 60, placeholder: "e.g. 4K at 60 fps" },
      ],
    },
    {
      title: "Battery",
      fields: [
        { key: "batteryMah", label: "Battery capacity", type: "number", min: 500, max: 20000, unit: "mAh", placeholder: "e.g. 5000" },
        {
          key: "batteryHealth",
          label: "Battery health",
          type: "number",
          min: 1,
          max: 100,
          unit: "%",
          placeholder: "e.g. 88",
          hint: "Important for used iPhones (Settings → Battery → Battery Health).",
        },
        { key: "chargingSpeed", label: "Charging speed", type: "text", max: 40, placeholder: "e.g. 25 W fast charging" },
        { key: "wirelessCharging", label: "Wireless charging", type: "yesno" },
      ],
    },
    {
      title: "Other details",
      fields: [
        { key: "colour", label: "Colour", type: "select", options: COLOURS, custom: true },
        { key: "sim", label: "SIM", type: "select", options: ["Single SIM", "Dual SIM", "eSIM", "Physical SIM + eSIM"] },
        { key: "network", label: "Network", type: "select", options: ["5G", "4G LTE"], custom: true },
        { key: "operatingSystem", column: "operatingSystem", label: "Operating system", type: "select", options: ["iOS", "Android"] },
        { key: "biometrics", label: "Face ID / fingerprint", type: "select", options: ["Face ID", "Fingerprint", "Face unlock + fingerprint", "None"] },
        { key: "chargerIncluded", label: "Charger included", type: "yesno" },
        { key: "boxIncluded", label: "Original box included", type: "yesno" },
      ],
    },
  ],
  suggestName: (v) => join([v("brand") === "Apple" && /^iphone/i.test(v("model")) ? "" : v("brand"), v("model")], " ") + tail([storageText(v), v("colour")], " "),
};

// ---------------------------------------------------------------------------
// Other kinds
// ---------------------------------------------------------------------------

const desktop: KindDef = {
  kind: "desktop",
  noun: "desktop",
  brands: ["HP", "Dell", "Lenovo", "Apple", "ASUS", "Acer", "MSI"],
  namePlaceholder: "e.g. HP EliteDesk 800 G4 SFF",
  sections: [
    {
      title: "Model",
      fields: [
        { key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. EliteDesk 800 G4" },
        { key: "formFactor", label: "Form factor", type: "select", options: ["Tower", "Small form factor (SFF)", "Mini PC", "All-in-One", "Workstation"], custom: true },
        {
          key: "desktopUse",
          label: "Good for",
          type: "multi",
          options: ["Gaming", "Business", "Workstation", "Custom build"],
          hint: "Tick all that fit. Decides which desktop sections it appears in.",
        },
      ],
    },
    { title: "Processor", fields: processorFields("e.g. Intel Core i5-8500") },
    {
      title: "Memory and storage",
      fields: [
        { key: "ramGb", column: "ramGb", label: "RAM", type: "select", options: sizes([4, 8, 16, 32, 64, 128]), custom: true, numeric: true },
        { key: "storageGb", column: "storageGb", label: "Storage", type: "select", options: sizes([128, 256, 512, 1024, 2048, 4096]), custom: true, numeric: true },
        { key: "storageType", column: "storageType", label: "Storage type", type: "select", options: STORAGE_TYPE_OPTIONS, hint: "Choose NVMe only if you've checked; otherwise “SSD”." },
        ...ramDetailFields,
      ],
    },
    { title: "Graphics", fields: graphicsFields },
    { title: "Other details", fields: [{ key: "operatingSystem", column: "operatingSystem", label: "Operating system", type: "select", options: OS_COMPUTER, custom: true }] },
  ],
  suggestName: (v) => join([v("brand"), v("model"), v("formFactor") && v("formFactor").replace(/ \(SFF\)/, "")], " ") + tail([family(v), memory(v)]),
};

const aio: KindDef = {
  kind: "aio",
  noun: "all-in-one",
  brands: ["HP", "Dell", "Lenovo", "Apple", "ASUS", "Acer", "MSI"],
  namePlaceholder: 'e.g. HP ProOne 440 G6 23.8" All-in-One',
  sections: [
    {
      title: "Model",
      fields: [{ key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. ProOne 440 G6" }],
    },
    {
      title: "Screen",
      fields: [
        { key: "screenSize", label: "Screen size", type: "select", options: ["21.5", "22", "23.8", "24", "27", "32"].map((s) => ({ value: s, label: `${s}"` })), custom: true },
        { key: "resolution", label: "Resolution", type: "select", options: ["HD", "Full HD", "QHD", "4K", "4.5K Retina", "5K Retina"], custom: true },
        { key: "touchscreen", label: "Touchscreen", type: "yesno" },
      ],
    },
    { title: "Processor", fields: processorFields("e.g. Intel Core i5-10500T") },
    {
      title: "Memory and storage",
      fields: [
        { key: "ramGb", column: "ramGb", label: "RAM", type: "select", options: sizes([4, 8, 16, 32, 64]), custom: true, numeric: true },
        { key: "storageGb", column: "storageGb", label: "Storage", type: "select", options: sizes([128, 256, 512, 1024, 2048]), custom: true, numeric: true },
        { key: "storageType", column: "storageType", label: "Storage type", type: "select", options: STORAGE_TYPE_OPTIONS, hint: "Choose NVMe only if you've checked; otherwise “SSD”." },
        ...ramDetailFields,
      ],
    },
    { title: "Graphics", fields: graphicsFields },
    {
      title: "Other details",
      fields: [
        { key: "webcam", label: "Webcam", type: "yesno" },
        { key: "keyboardMouse", label: "Keyboard and mouse included", type: "yesno" },
        { key: "operatingSystem", column: "operatingSystem", label: "Operating system", type: "select", options: OS_COMPUTER, custom: true },
      ],
    },
  ],
  suggestName: (v) => join([v("brand"), v("model"), v("screenSize") && `${v("screenSize")}"`, "All-in-One"], " ") + tail([family(v), memory(v)]),
};

const tablet: KindDef = {
  kind: "tablet",
  noun: "tablet",
  brands: ["Apple", "Samsung", "Lenovo", "Huawei", "Xiaomi", "Microsoft", "Amazon", "Tecno", "Infinix"],
  namePlaceholder: "e.g. iPad 9th generation 64GB Wi-Fi",
  sections: [
    {
      title: "Model",
      fields: [
        { key: "model", column: "model", label: "Model", type: "search", suggestions: { on: "brand", map: { Apple: ["iPad", "iPad mini", "iPad Air", "iPad Pro 11\"", "iPad Pro 12.9\"", "iPad Pro 13\""], Samsung: ["Galaxy Tab A9", "Galaxy Tab A9+", "Galaxy Tab S6 Lite", "Galaxy Tab S9", "Galaxy Tab S9 FE"], Lenovo: ["Tab M10", "Tab M11", "Tab P11", "Tab P12"], Microsoft: ["Surface Pro", "Surface Go"] } }, placeholder: "e.g. iPad Air" },
        { key: "deviceGeneration", label: "Generation", type: "text", placeholder: "e.g. 9th generation, 2021" },
      ],
    },
    {
      title: "Memory and storage",
      fields: [
        { key: "storageGb", column: "storageGb", label: "Storage", type: "select", options: sizes([32, 64, 128, 256, 512, 1024, 2048]), custom: true, numeric: true },
        { key: "ramGb", column: "ramGb", label: "RAM", type: "select", options: sizes([2, 3, 4, 6, 8, 12, 16]), custom: true, numeric: true },
        { key: "expandableStorage", label: "Memory card slot", type: "select", options: ["No", "microSD up to 256 GB", "microSD up to 512 GB", "microSD up to 1 TB"], custom: true },
        { key: "processor", column: "processor", label: "Chipset (optional)", type: "text", placeholder: "e.g. Apple M1, Snapdragon 8 Gen 2" },
      ],
    },
    {
      title: "Tablet details",
      fields: [
        { key: "screenSize", label: "Screen size (inches)", type: "text", placeholder: 'e.g. 10.2' },
        { key: "connectivity", label: "Connectivity", type: "select", options: ["Wi-Fi", "Wi-Fi + Cellular"] },
        { key: "sim", label: "SIM", type: "select", options: ["No SIM", "Single SIM", "eSIM", "Physical SIM + eSIM"] },
        { key: "operatingSystem", column: "operatingSystem", label: "Operating system", type: "select", options: ["iPadOS", "Android", "Windows"], custom: true },
        { key: "colour", label: "Colour", type: "select", options: COLOURS, custom: true },
        { key: "batteryHealth", label: "Battery health", type: "number", min: 1, max: 100, unit: "%", placeholder: "e.g. 90" },
      ],
    },
  ],
  suggestName: (v) => join([v("brand") === "Apple" ? "" : v("brand"), v("model"), v("deviceGeneration")], " ") + tail([storageText(v), v("connectivity")], " "),
};

const monitor: KindDef = {
  kind: "monitor",
  noun: "monitor",
  brands: ["Dell", "HP", "Lenovo", "Samsung", "LG", "AOC", "ASUS", "Acer", "BenQ", "Philips", "MSI"],
  namePlaceholder: 'e.g. Dell P2419H 24" Full HD',
  sections: [
    {
      title: "Model",
      fields: [
        { key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. P2419H" },
        {
          key: "monitorUse",
          label: "Good for",
          type: "multi",
          options: ["Gaming", "Business", "Professional"],
          hint: "Tick all that fit. Decides which monitor sections it appears in.",
        },
      ],
    },
    {
      title: "Screen",
      fields: [
        { key: "aspectRatio", label: "Aspect ratio", type: "select", options: ["16:9", "16:10", "21:9 ultrawide", "32:9 super ultrawide"], custom: true },
        { key: "screenSize", label: "Screen size", type: "select", options: ["19", "20", "22", "23.8", "24", "27", "32", "34", "49"].map((s) => ({ value: s, label: `${s}"` })), custom: true },
        { key: "resolution", label: "Resolution", type: "select", options: RESOLUTIONS, custom: true },
        { key: "refreshRate", label: "Refresh rate", type: "select", options: REFRESH, custom: true },
        { key: "panelType", label: "Panel type", type: "select", options: ["IPS", "VA", "TN", "OLED"], custom: true },
        { key: "ports", label: "Connections", type: "multi", options: ["HDMI", "DisplayPort", "VGA", "DVI", "USB-C"] },
      ],
    },
  ],
  suggestName: (v) => join([v("brand"), v("model"), v("screenSize") && `${v("screenSize")}"`, v("resolution")], " "),
};

/** The first part of each line decides the Accessories section it appears in. */
export const ACCESSORY_TYPES = [
  "Laptop charger", "Phone charger", "Wireless charger", "Power bank",
  "Keyboard", "Mouse", "Keyboard and mouse set",
  "Headphones", "Headset", "Earphones", "Earbuds",
  "Laptop bag", "USB hub", "Docking station",
  "Flash drive", "External hard drive", "External SSD", "SSD", "Memory card",
  "Cable", "Adapter", "Laptop stand", "Cooling pad",
  "Laptop battery", "Speaker", "Phone case", "Screen protector", "Webcam", "Smartwatch", "RAM module", "Other",
];

const accessory: KindDef = {
  kind: "accessory",
  noun: "accessory",
  brands: ["HP", "Dell", "Lenovo", "Apple", "Samsung", "Logitech", "Oraimo", "Anker", "JBL", "Sony", "SanDisk", "Kingston", "Generic"],
  namePlaceholder: "e.g. HP 65W USB-C laptop charger",
  sections: [
    {
      title: "Accessory",
      fields: [
        { key: "accessoryType", label: "Type", type: "search", suggestions: ACCESSORY_TYPES, placeholder: "Start typing, e.g. Charger" },
        { key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. TPN-CA16" },
        { key: "compatibility", label: "Works with", type: "text", placeholder: "e.g. HP EliteBook 840 G5–G8", wide: true },
        { key: "connection", label: "Connection", type: "select", options: ["Wired USB", "USB-C", "Lightning", "Bluetooth", "Wireless 2.4 GHz", "3.5 mm jack", "Mains plug"], custom: true },
        { key: "colour", label: "Colour", type: "select", options: COLOURS, custom: true },
        { key: "capacity", label: "Capacity / power", type: "text", placeholder: "e.g. 65 W, 10000 mAh, 64 GB" },
      ],
    },
  ],
  suggestName: (v) => join([v("brand"), v("model"), v("accessoryType")], " "),
};

const networking: KindDef = {
  kind: "networking",
  noun: "networking item",
  brands: ["TP-Link", "Huawei", "Tenda", "Cisco", "Ubiquiti", "MikroTik", "Netgear", "D-Link", "ZTE"],
  namePlaceholder: "e.g. TP-Link Archer C6 router",
  sections: [
    {
      title: "Device",
      fields: [
        { key: "deviceType", label: "Type", type: "search", suggestions: ["Router", "Switch", "Access point", "MiFi / 4G router", "5G router", "Range extender", "Network card", "Network cable", "Patch panel"], placeholder: "e.g. Router" },
        { key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. Archer C6" },
        { key: "wireless", label: "Wireless standard", type: "select", options: ["Wi-Fi 4", "Wi-Fi 5", "Wi-Fi 6", "Wi-Fi 6E", "Wi-Fi 7", "None (wired)"], custom: true },
        { key: "mobileNetwork", label: "Mobile network", type: "select", options: ["4G LTE", "5G"] },
        { key: "ports", label: "Ports", type: "text", placeholder: "e.g. 4 × Gigabit LAN, 1 × WAN" },
      ],
    },
  ],
  suggestName: (v) => join([v("brand"), v("model"), v("deviceType")], " "),
};

const other: KindDef = {
  kind: "other",
  noun: "product",
  brands: [],
  namePlaceholder: "e.g. Epson L3250 printer",
  sections: [{ title: "Details", fields: [{ key: "model", column: "model", label: "Model", type: "text" }] }],
  suggestName: (v) => join([v("brand"), v("model")], " "),
};

const tv: KindDef = {
  kind: "tv",
  noun: "TV",
  brands: ["Samsung", "LG", "Hisense", "TCL", "Sony", "Vitron", "Skyworth", "Synix", "Haier", "Xiaomi", "Philips", "Panasonic"],
  namePlaceholder: 'e.g. Samsung 55" Crystal UHD 4K Smart TV',
  sections: [
    {
      title: "Model",
      fields: [{ key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. UA55CU7000" }],
    },
    {
      title: "Screen",
      fields: [
        { key: "screenSize", label: "Screen size", type: "select", options: ["24", "32", "40", "43", "50", "55", "58", "65", "70", "75", "85", "98"].map((s) => ({ value: s, label: `${s}"` })), custom: true },
        { key: "resolution", label: "Resolution", type: "select", options: ["HD", "Full HD", "4K UHD", "8K"], custom: true },
        { key: "panelType", label: "Panel type", type: "select", options: ["LED", "QLED", "OLED", "Neo QLED / Mini-LED", "NanoCell"], custom: true },
        { key: "refreshRate", label: "Refresh rate", type: "select", options: ["50/60Hz", "100/120Hz", "144Hz"], custom: true },
        { key: "hdr", label: "HDR", type: "multi", options: ["HDR10", "HDR10+", "Dolby Vision", "HLG"] },
      ],
    },
    {
      title: "Smart features",
      fields: [
        { key: "smart", label: "Smart TV", type: "yesno" },
        { key: "smartPlatform", label: "Smart system", type: "select", options: ["Android TV", "Google TV", "Tizen", "webOS", "VIDAA", "Roku TV", "Fire TV", "Linux"], custom: true },
        { key: "digitalTuner", label: "Free-to-air digital tuner (DVB-T2)", type: "yesno" },
        { key: "ports", label: "Connections", type: "multi", options: ["HDMI", "USB", "Wi-Fi", "Bluetooth", "Ethernet", "Optical audio", "AV in"] },
        { key: "hdmiPorts", label: "HDMI ports", type: "number", min: 0, max: 8, placeholder: "e.g. 3" },
      ],
    },
    {
      title: "Sound and other details",
      fields: [
        { key: "speakerW", label: "Speaker output", type: "number", min: 1, max: 500, unit: "W", placeholder: "e.g. 20" },
        { key: "wallMount", label: "Wall bracket included", type: "yesno" },
        { key: "standIncluded", label: "Table stand included", type: "yesno" },
      ],
    },
  ],
  suggestName: (v) => join([v("brand"), v("screenSize") && `${v("screenSize")}"`, v("model"), v("resolution"), v("smart") === "true" ? "Smart TV" : "TV"], " "),
};

const audio: KindDef = {
  kind: "audio",
  noun: "sound bar",
  brands: ["Samsung", "LG", "Sony", "JBL", "Bose", "Hisense", "TCL", "Vitron", "Polk Audio", "Yamaha", "Philips"],
  namePlaceholder: "e.g. Samsung HW-B550 2.1 Sound Bar",
  sections: [
    {
      title: "Model",
      fields: [{ key: "model", column: "model", label: "Model", type: "text", placeholder: "e.g. HW-B550" }],
    },
    {
      title: "Sound",
      fields: [
        { key: "channels", label: "Channels", type: "select", options: ["2.0", "2.1", "3.1", "5.1", "5.1.2", "7.1", "7.1.4"], custom: true, hint: "e.g. 2.1 = left and right speakers plus a subwoofer." },
        { key: "totalPowerW", label: "Total power", type: "number", min: 1, max: 2000, unit: "W", placeholder: "e.g. 410" },
        { key: "subwoofer", label: "Subwoofer", type: "select", options: ["None", "Built-in", "Wireless", "Wired"] },
        { key: "dolbyAtmos", label: "Dolby Atmos", type: "yesno" },
        { key: "dtsX", label: "DTS:X", type: "yesno" },
      ],
    },
    {
      title: "Connections and other details",
      fields: [
        { key: "connectivity", label: "Connections", type: "multi", options: ["HDMI eARC", "HDMI ARC", "Optical", "Bluetooth", "Wi-Fi", "USB", "AUX"] },
        { key: "remoteIncluded", label: "Remote included", type: "yesno" },
        { key: "wallMount", label: "Wall bracket included", type: "yesno" },
        { key: "colour", label: "Colour", type: "select", options: ["Black", "Silver", "White", "Grey"], custom: true },
      ],
    },
  ],
  suggestName: (v) => join([v("brand"), v("model"), v("channels"), "Sound Bar"], " "),
};

export const KINDS: Record<CategoryKind, KindDef> = { laptop, phone, desktop, aio, tablet, monitor, tv, audio, accessory, networking, other };

export const kindLabels: Record<CategoryKind, string> = {
  laptop: "Laptops",
  phone: "Smartphones",
  desktop: "Desktop computers",
  aio: "All-in-One computers",
  tablet: "Tablets",
  monitor: "Monitors",
  tv: "TVs",
  audio: "Sound bars and audio",
  accessory: "Accessories",
  networking: "Networking equipment",
  other: "Other electronics",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function join(parts: (string | false | undefined)[], sep: string) {
  return parts.filter(Boolean).join(sep).replace(/\s+/g, " ").trim();
}
function tail(parts: (string | false | undefined)[], sep = ", ") {
  const t = join(parts, sep);
  return t ? (sep === ", " ? ` ${t}` : ` ${t}`) : "";
}
function family(v: FieldReader) {
  return v("processorFamily") ? v("processorFamily") : "";
}
function storageText(v: FieldReader) {
  return v("storageGb") ? gb(Number(v("storageGb"))).replace(" ", "") : "";
}
function memory(v: FieldReader) {
  if (!v("ramGb") && !v("storageGb")) return "";
  return `${v("ramGb") ? `${v("ramGb")}GB` : "?"}/${v("storageGb") ? gb(Number(v("storageGb"))).replace(" ", "") : "?"}`;
}

export const allFields = (kind: CategoryKind) => KINDS[kind].sections.flatMap((s) => s.fields);
export const attributeFields = (kind: CategoryKind) => allFields(kind).filter((f) => !f.column);

const optionValues = (opts: Option[]) => opts.map((o) => (typeof o === "string" ? o : o.value));
export const optionList = (opts: Option[]) => opts.map((o) => (typeof o === "string" ? { value: o, label: o } : o));

/**
 * Checks and cleans the attributes for a kind. Unknown keys (left over from
 * another category) are dropped; empty values are removed. Returns either
 * clean attributes or field errors keyed "attributes.<key>".
 */
export function cleanAttributes(
  kind: CategoryKind,
  input: Record<string, unknown>,
): { ok: true; attributes: Attributes } | { ok: false; errors: Record<string, string> } {
  const out: Attributes = {};
  const errors: Record<string, string> = {};
  for (const f of attributeFields(kind)) {
    const raw = input[f.key];
    if (raw === undefined || raw === null || raw === "" || (Array.isArray(raw) && raw.length === 0)) continue;
    const err = (m: string) => (errors[`attributes.${f.key}`] = m);
    switch (f.type) {
      case "yesno": {
        if (raw === true || raw === "true" || raw === "yes") out[f.key] = true;
        else if (raw === false || raw === "false" || raw === "no") out[f.key] = false;
        else err("Choose Yes or No.");
        break;
      }
      case "number": {
        const n = Number(String(raw).replace(/[,\s%]|mah/gi, ""));
        if (!Number.isInteger(n) || n < f.min || n > f.max) err(`Enter a whole number from ${f.min} to ${f.max}.`);
        else out[f.key] = n;
        break;
      }
      case "multi": {
        const list = (Array.isArray(raw) ? raw : [raw]).map(String);
        if (list.some((x) => !f.options.includes(x))) err("Choose from the list.");
        else out[f.key] = f.options.filter((o) => list.includes(o));
        break;
      }
      case "select":
      case "dependent": {
        const v = String(raw).trim();
        if (v.length > 80) { err("Keep this under 80 characters."); break; }
        const allowed =
          f.type === "select" ? optionValues(f.options) : optionValues(Object.values(f.options).flat());
        if (!f.custom && !allowed.includes(v)) { err("Choose from the list."); break; }
        if (f.type === "select" && f.numeric) {
          const n = Number(v);
          if (!Number.isInteger(n) || n < 1 || n > 4096) { err("Enter a whole number."); break; }
          out[f.key] = n;
        } else out[f.key] = v;
        break;
      }
      default: {
        const v = String(raw).trim();
        const max = f.type === "text" && f.max ? f.max : 120;
        if (v.length > max) err(`Keep this under ${max} characters.`);
        else out[f.key] = v;
      }
    }
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, attributes: out };
}

/** For the form: attribute values as text ("true"/"false" for yes/no). */
export function attributesToForm(attrs: Attributes | null | undefined): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(attrs ?? {})) out[k] = Array.isArray(v) ? v.map(String) : String(v);
  return out;
}

/**
 * Lets the form schema accept the attribute map; real checks happen in
 * cleanAttributes. Dropdowns nobody touched send no value (undefined), which
 * simply means "not filled in", so those are dropped here.
 */
export const attributesInput = z
  .record(z.string(), z.union([z.string(), z.array(z.string())]).nullish())
  .default({})
  .transform((o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as Record<string, string | string[]>);

const processorText = (a: Attributes) => {
  const fam = a.processorFamily ? String(a.processorFamily) : "";
  if (!fam) return "";
  const brand = a.processorBrand ? String(a.processorBrand) : "";
  const gen = a.generation ? ` (${ordinal(String(a.generation))} Gen)` : "";
  return `${brand && !fam.startsWith(brand) ? `${brand} ` : ""}${fam}${gen}`;
};

/**
 * Fills product columns from structured details, so listings, search and the
 * existing filters keep working: e.g. "Intel Core i7 (11th Gen)" when no exact
 * processor model was typed, and a display summary like "14" Full HD, 60Hz".
 */
export function derivedColumns(kind: CategoryKind, a: Attributes, cols: { processor?: string | null; graphics?: string | null }) {
  const display = [a.screenSize && `${a.screenSize}"`, a.resolution, a.refreshRate && a.refreshRate !== "60Hz" ? a.refreshRate : ""]
    .filter(Boolean)
    .join(" ")
    .trim();
  const computer = kind === "laptop" || kind === "desktop" || kind === "aio";
  return {
    processor: cols.processor?.trim() || (computer ? processorText(a) : "") || null,
    graphics: cols.graphics?.trim() || (computer && a.graphicsType ? String(a.graphicsType) : "") || null,
    display: display || null,
  };
}

/** How one attribute is shown to customers. */
export function formatAttribute(f: SpecField, v: AttributeValue): string {
  if (f.type === "yesno") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.join(", ");
  if (f.type === "number") return `${v}${f.unit === "%" ? "%" : f.unit ? ` ${f.unit}` : ""}`;
  if (f.type === "select") {
    const o = optionList(f.options).find((x) => x.value === String(v));
    if (o) return o.label;
    if (f.numeric) return gb(Number(v));
  }
  if (f.key === "screenSize" && /^\d+(\.\d+)?$/.test(String(v))) return `${v}"`;
  return String(v);
}

type SpecSource = {
  brand: string;
  processor: string | null;
  ramGb: number | null;
  storageGb: number | null;
  storageType: string | null;
  graphics: string | null;
  display: string | null;
  operatingSystem: string | null;
  model: string | null;
  attributes: Attributes;
};

export type SpecGroup = { title: string; rows: [string, string][] };

/**
 * Specification groups for the product page, following the category's form:
 * "Processor", "Memory and storage", "Display", "Camera"… Only filled-in
 * values appear; nothing is guessed, so an empty group is left out entirely.
 * The first group always starts with the brand.
 */
export function specGroups(kind: CategoryKind, p: SpecSource): SpecGroup[] {
  const a = p.attributes ?? {};
  const chipset = kind === "phone" || kind === "tablet";
  const groups: SpecGroup[] = KINDS[kind].sections.map((section) => {
    const rows: [string, string][] = [];
    for (const f of section.fields) {
      if (f.column) {
        if (f.column === "brand") continue;
        const v = p[f.column];
        if (v === null || v === undefined || v === "") continue;
        const label = f.column === "processor" ? (chipset ? "Chipset" : "Processor") : f.column === "graphics" ? "Graphics" : f.label.replace(/ \(optional\)$/, "");
        rows.push([label, f.column === "ramGb" || f.column === "storageGb" ? gb(Number(v)) : String(v)]);
        continue;
      }
      // Shown via the exact model when one was typed.
      if (f.key === "graphicsType" && p.graphics) continue;
      if ((f.key === "processorBrand" || f.key === "processorFamily") && p.processor) continue;
      const v = a[f.key];
      if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
      rows.push([f.label.replace(/ \(optional\)$/, ""), formatAttribute(f, v)]);
    }
    return { title: section.title, rows };
  });

  // The brand leads the first group ("Model" / "Details").
  groups[0].rows.unshift(["Brand", p.brand]);

  // Older listings: values whose field lives elsewhere in this form.
  const all = groups.flatMap((g) => g.rows);
  if (p.processor && !all.some(([l]) => l === "Processor" || l === "Chipset")) {
    const g = groups.find((x) => /processor|chipset/i.test(x.title)) ?? groups[0];
    g.rows.unshift([chipset ? "Chipset" : "Processor", p.processor]);
  }
  if (p.display && !["screenSize", "resolution"].some((k) => a[k])) {
    const g = groups.find((x) => /display|screen/i.test(x.title)) ?? groups[groups.length - 1];
    g.rows.push(["Display", p.display]);
  }
  return groups.filter((g) => g.rows.length > 0);
}

/** The same specifications as one flat list of rows. */
export function specRows(kind: CategoryKind, p: SpecSource): [string, string][] {
  return specGroups(kind, p).flatMap((g) => g.rows);
}

/**
 * Turns specification rows from the earlier forms ("Touchscreen: Yes",
 * "Battery: 5000 mAh"…) into structured details when a product is edited.
 * Returns the details found and the rows to keep as extra specifications.
 */
export function liftLegacySpecs(kind: CategoryKind, specs: { label: string; value: string }[]) {
  const found: Record<string, string> = {};
  const keep: { label: string; value: string }[] = [];
  const yes = (v: string) => (/^(yes|y|true)$/i.test(v.trim()) ? "true" : /^(no|n|false)$/i.test(v.trim()) ? "false" : "");
  for (const s of specs) {
    const l = s.label.trim().toLowerCase();
    const v = s.value.trim();
    let key = "";
    let val = "";
    if (l === "touchscreen" && (kind === "laptop") && yes(v)) [key, val] = ["touchscreen", yes(v)];
    else if (l === "design" && kind === "laptop" && /360|convertible|2-in-1/i.test(v)) [key, val] = ["convertible", "true"];
    else if (kind === "phone") {
      if (l === "battery" && /^\d{3,5}\s*mah$/i.test(v)) [key, val] = ["batteryMah", v.replace(/\D/g, "")];
      else if (l === "main camera") [key, val] = ["mainCamera", v];
      else if (l === "front camera") [key, val] = ["frontCamera", v];
      else if (l === "colour" || l === "color") [key, val] = ["colour", v];
      else if (l === "network" && /^(5g|4g)/i.test(v)) [key, val] = ["network", /^5g/i.test(v) ? "5G" : "4G LTE"];
      else if (l === "sim") {
        const m = { "dual sim": "Dual SIM", "single sim": "Single SIM", "esim only": "eSIM", "dual sim + esim": "Physical SIM + eSIM" }[v.toLowerCase()];
        if (m) [key, val] = ["sim", m];
      }
    }
    if (key) found[key] = val;
    else keep.push(s);
  }
  return { found, keep };
}
