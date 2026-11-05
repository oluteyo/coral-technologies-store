"use client";

import { saveSettings } from "@/app/admin/actions/catalog-settings";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "./notice";
import { inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

type Settings = {
  storeName: string;
  tagline: string | null;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string | null;
  addressBuilding: string | null;
  addressFloor: string | null;
  addressShop: string | null;
  announcement: string | null;
  deliveryFeeKes: number;
  lowStockThreshold: number;
};

const fields: { name: string; label: string; hint?: string; key: keyof Settings | "whatsapp" | "phone"; wide?: boolean; inputMode?: "numeric" | "tel" | "email" }[] = [
  { name: "storeName", label: "Shop name", key: "storeName" },
  { name: "tagline", label: "Tagline", key: "tagline" },
  { name: "phone", label: "Phone number", key: "phone", inputMode: "tel" },
  { name: "whatsapp", label: "WhatsApp number", hint: "Orders and enquiries are sent here.", key: "whatsapp", inputMode: "tel" },
  { name: "email", label: "Email (optional)", key: "email", inputMode: "email" },
  { name: "addressBuilding", label: "Building", key: "addressBuilding" },
  { name: "addressFloor", label: "Floor", key: "addressFloor" },
  { name: "addressShop", label: "Shop number", key: "addressShop" },
  { name: "announcement", label: "Announcement bar (optional)", hint: "Shown at the very top of every page, e.g. “Back to school offers this week”. Empty shows the shop address.", key: "announcement", wide: true },
  { name: "deliveryFeeKes", label: "Delivery fee (KES)", hint: "Charged on delivery orders. Collection is free.", key: "deliveryFeeKes", inputMode: "numeric" },
  { name: "lowStockThreshold", label: "Low-stock alert at", hint: "Products with this many or fewer are flagged.", key: "lowStockThreshold", inputMode: "numeric" },
];

export function SettingsForm({ settings }: { settings: Settings }) {
  const { run, pending, result } = useAction(saveSettings);
  const errors = result && !result.ok ? result.fieldErrors ?? {} : {};
  const value = (key: string) => {
    if (key === "phone") return settings.phoneDisplay;
    if (key === "whatsapp") return `0${settings.whatsappNumber.slice(3)}`;
    const v = settings[key as keyof Settings];
    return v === null || v === undefined ? "" : String(v);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(Object.fromEntries(new FormData(e.currentTarget)));
      }}
      className="grid gap-4 md:grid-cols-2"
    >
      {fields.map((f) => (
        <div key={f.name} className={f.wide ? "md:col-span-2" : ""}>
          <label htmlFor={`set-${f.name}`} className={labelClass}>{f.label}</label>
          {f.hint ? <p id={`set-${f.name}-hint`} className="text-xs text-ink-subtle">{f.hint}</p> : null}
          <input
            id={`set-${f.name}`}
            name={f.name}
            defaultValue={value(f.key)}
            inputMode={f.inputMode}
            aria-describedby={f.hint ? `set-${f.name}-hint` : undefined}
            aria-invalid={errors[f.name] ? true : undefined}
            className={`${inputClass} mt-1`}
          />
          {errors[f.name] ? <p className="mt-1 text-xs text-brand-red">{errors[f.name]}</p> : null}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <button type="submit" disabled={pending} className={buttonClasses("primary", "md")}>{pending ? "Saving…" : "Save settings"}</button>
        <div className="flex-1"><Notice result={result} /></div>
      </div>
    </form>
  );
}
