/**
 * The few details shown on a product card, chosen per kind of product:
 *
 * - Business laptops: processor (with generation), RAM, storage, screen size.
 * - Gaming laptops: processor, graphics card (with VRAM), RAM, storage, refresh rate.
 * - Phones: RAM and storage, screen size, main camera, battery.
 * - TVs: screen size, resolution, panel type, smart system.
 * - Sound bars: channels, total power, subwoofer, Dolby Atmos.
 * - Tablets, desktops, monitors, accessories, networking: their own short lists.
 *
 * Only values the shop has actually entered are shown. Nothing is guessed:
 * a missing generation stays missing, VRAM is never shown as RAM, and an
 * SSD is only called NVMe when the listing says so. Everything else is on
 * the product page.
 */
import { GENERATIONS } from "./specs";
import type { Attributes } from "./specs";
import type { CategoryKind } from "./kinds";

export type CardSpecInput = {
  processor: string | null;
  ramGb: number | null;
  storageGb: number | null;
  storageType: string | null;
  graphics: string | null;
  display: string | null;
  model: string | null;
  attributes: Attributes;
  category: { slug: string; kind: CategoryKind };
};

export type CardSpec = { key: string; label: string; text: string };

const MAX = 4;

const gb = (n: number) => (n >= 1024 ? `${n / 1024} TB` : `${n} GB`);
const str = (v: unknown) => (v === undefined || v === null || v === "" ? "" : String(v));
const ord = (n: string) => {
  const v = Number(n);
  const s = v % 100 >= 11 && v % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[v % 10] ?? "th";
  return `${v}${s}`;
};

/** "Intel Core i7 (11th Gen)" → "Core i7 · 11th Gen"; exact models stay as typed. */
function processorText(p: CardSpecInput): string {
  const a = p.attributes;
  const raw = (p.processor ?? "").trim();
  const fam = str(a.processorFamily);
  const gen = str(a.generation);
  const genText = gen && GENERATIONS.includes(gen) ? `${ord(gen)} Gen` : "";
  if (raw) {
    // Shorten the brand prefix only; keep the model and any generation the listing states.
    const short = raw.replace(/^Intel\s+(?=Core|Celeron|Pentium)/i, "").replace(/^AMD\s+(?=Ryzen)/i, "").replace(/\s*\((\d{1,2}(?:st|nd|rd|th)(?:\/\d{1,2}(?:st|nd|rd|th))?) Gen\)$/i, " · $1 Gen");
    return genText && !/gen\b|\d{4,5}[a-z]*\b/i.test(short) ? `${short} · ${genText}` : short;
  }
  if (fam) return genText ? `${fam} · ${genText}` : fam;
  return "";
}

function storageText(p: CardSpecInput): string {
  if (!p.storageGb) return "";
  return `${gb(p.storageGb)}${p.storageType ? ` ${p.storageType}` : ""}`;
}

/** Screen size from the structured field, or the first inches value in an older display text. */
function screenText(p: CardSpecInput): string {
  const s = str(p.attributes.screenSize);
  if (s) return /^\d+(\.\d+)?$/.test(s) ? `${s}"` : s;
  const m = (p.display ?? "").match(/(\d{1,2}(?:\.\d)?)\s*(?:"|”|in\b|inch)/i);
  return m ? `${m[1]}"` : "";
}

function gpuText(p: CardSpecInput): string {
  const a = p.attributes;
  const name = (p.graphics ?? "").trim() || str(a.graphicsType);
  if (!name) return "";
  const vram = Number(a.vramGb);
  return vram ? `${name.replace(/^NVIDIA\s+GeForce\s+/i, "")} · ${gb(vram)}` : name.replace(/^NVIDIA\s+GeForce\s+/i, "");
}

/** Refresh rate from the structured field, or as stated in an older display text ("15.6\" 144Hz"). */
function refreshText(p: CardSpecInput): string {
  const r = str(p.attributes.refreshRate);
  if (r) return r;
  const m = (p.display ?? "").match(/(\d{2,3})\s*Hz\b/i);
  return m ? `${m[1]}Hz` : "";
}

const isGaming = (p: CardSpecInput) => /gaming/i.test(p.category.slug);

export function cardSpecs(p: CardSpecInput): CardSpec[] {
  const a = p.attributes;
  const s = (key: string, label: string, text: string): CardSpec | null => (text ? { key, label, text } : null);
  const ram = p.ramGb ? `${gb(p.ramGb)} RAM` : "";
  let list: (CardSpec | null)[];

  switch (p.category.kind) {
    case "laptop":
      list = isGaming(p)
        ? [
            s("processor", "Processor", processorText(p)),
            s("gpu", "Graphics", gpuText(p)),
            s("ram", "RAM", ram),
            s("storage", "Storage", storageText(p)),
            s("refresh", "Refresh rate", refreshText(p)),
          ]
        : [
            s("processor", "Processor", processorText(p)),
            s("ram", "RAM", ram),
            s("storage", "Storage", storageText(p)),
            s("screen", "Screen", screenText(p)),
          ];
      break;
    case "desktop":
      list = [s("processor", "Processor", processorText(p)), s("ram", "RAM", ram), s("storage", "Storage", storageText(p)), s("gpu", "Graphics", gpuText(p))];
      break;
    case "aio":
      list = [s("screen", "Screen", screenText(p)), s("processor", "Processor", processorText(p)), s("ram", "RAM", ram), s("storage", "Storage", storageText(p))];
      break;
    case "phone":
      list = [
        // RAM and storage together ("8 GB RAM · 256 GB"), so camera and battery fit too.
        s("memory", "RAM and storage", [ram, p.storageGb ? gb(p.storageGb) : ""].filter(Boolean).join(" · ")),
        s("screen", "Screen", screenText(p)),
        s("camera", "Main camera", str(a.mainCamera) ? `${str(a.mainCamera)} camera` : ""),
        s("battery", "Battery", a.batteryMah ? `${a.batteryMah} mAh` : ""),
      ];
      break;
    case "tablet":
      list = [
        s("storage", "Storage", p.storageGb ? gb(p.storageGb) : ""),
        s("ram", "RAM", ram),
        s("screen", "Screen", screenText(p)),
        s("connectivity", "Connectivity", str(a.connectivity)),
      ];
      break;
    case "monitor":
      list = [s("screen", "Screen", screenText(p)), s("resolution", "Resolution", str(a.resolution)), s("refresh", "Refresh rate", str(a.refreshRate)), s("panel", "Panel", str(a.panelType))];
      break;
    case "tv":
      list = [
        s("screen", "Screen", screenText(p)),
        s("resolution", "Resolution", str(a.resolution)),
        s("panel", "Panel", str(a.panelType)),
        s("smart", "Smart system", str(a.smartPlatform) || (a.smart === true ? "Smart TV" : "")),
      ];
      break;
    case "audio":
      list = [
        s("channels", "Channels", str(a.channels) ? `${str(a.channels)} channel` : ""),
        s("power", "Total power", a.totalPowerW ? `${a.totalPowerW} W` : ""),
        s("subwoofer", "Subwoofer", str(a.subwoofer) && str(a.subwoofer) !== "None" ? `${str(a.subwoofer)} subwoofer` : ""),
        s("atmos", "Dolby Atmos", a.dolbyAtmos === true ? "Dolby Atmos" : ""),
      ];
      break;
    case "accessory":
      list = [s("type", "Type", str(a.accessoryType)), s("compat", "Works with", str(a.compatibility)), s("connection", "Connection", str(a.connection)), s("capacity", "Capacity", str(a.capacity))];
      break;
    case "networking":
      list = [s("type", "Type", str(a.deviceType)), s("wireless", "Wireless", str(a.wireless)), s("mobile", "Mobile network", str(a.mobileNetwork))];
      break;
    default:
      list = [s("processor", "Processor", processorText(p)), s("ram", "RAM", ram), s("storage", "Storage", storageText(p))];
  }
  return list.filter((x): x is CardSpec => x !== null).slice(0, isGaming(p) ? 5 : MAX);
}

/**
 * The details a product page shows prominently, right under the title:
 * laptops and desktops get processor generation, exact CPU, RAM, storage,
 * GPU and VRAM; phones get model, storage, RAM, colour and battery health;
 * TVs get screen size, resolution and display technology. Only entered
 * values are shown (never guessed).
 */
export function keySpecs(p: CardSpecInput): CardSpec[] {
  const a = p.attributes;
  const s = (key: string, label: string, text: string): CardSpec | null => (text ? { key, label, text } : null);
  const gen = str(a.generation);
  const generation = gen && GENERATIONS.includes(gen) ? `${ord(gen)} generation` : "";
  const exactCpu = (p.processor ?? "").trim() || str(a.processorFamily);
  const vram = Number(a.vramGb) ? gb(Number(a.vramGb)) : "";
  const gpu = (p.graphics ?? "").trim() || str(a.graphicsType);
  let list: (CardSpec | null)[];
  switch (p.category.kind) {
    case "laptop":
    case "desktop":
    case "aio":
      list = [
        s("generation", "Processor generation", generation),
        s("cpu", "Processor", exactCpu),
        s("ram", "RAM", p.ramGb ? gb(p.ramGb) : ""),
        s("storage", "Storage", storageText(p)),
        s("gpu", "Graphics", gpu),
        s("vram", "Graphics memory (VRAM)", vram),
        s("screen", "Screen", [screenText(p), str(a.resolution), refreshText(p)].filter(Boolean).join(" · ")),
      ];
      break;
    case "phone":
    case "tablet":
      list = [
        s("model", "Model", (p.model ?? "").trim()),
        s("storage", "Storage", p.storageGb ? gb(p.storageGb) : ""),
        s("ram", "RAM", p.ramGb ? gb(p.ramGb) : ""),
        s("colour", "Colour", str(a.colour)),
        s("battery", "Battery health", a.batteryHealth ? `${a.batteryHealth}%` : ""),
        s("network", "Network", str(a.network)),
      ];
      break;
    case "tv":
      list = [
        s("screen", "Screen size", screenText(p)),
        s("resolution", "Resolution", str(a.resolution)),
        s("panel", "Display technology", str(a.panelType)),
        s("smart", "Smart system", str(a.smartPlatform) || (a.smart === true ? "Smart TV" : a.smart === false ? "Not a smart TV" : "")),
        s("refresh", "Refresh rate", str(a.refreshRate)),
      ];
      break;
    default:
      list = cardSpecs(p);
  }
  return list.filter((x): x is CardSpec => x !== null);
}
