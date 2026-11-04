"use client";

import { useId, useState } from "react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

const uses = [
  "School and everyday use",
  "Business and office work",
  "Design and video editing",
  "Gaming",
  "Programming",
] as const;

const budgets = [
  "Under KES 30,000",
  "KES 30,000 – 50,000",
  "KES 50,000 – 80,000",
  "KES 80,000 – 120,000",
  "Above KES 120,000",
] as const;

const brandOptions = ["Any brand", "Dell", "HP", "Lenovo"] as const;
const conditions = ["Any condition", "Brand new", "Ex-UK", "Refurbished"] as const;

/**
 * Lets a customer describe the laptop they want and sends it to the shop on
 * WhatsApp. Opening WhatsApp does not mean the message was sent; the
 * customer still presses send in WhatsApp themselves.
 */
export function LaptopRequestCard({ whatsappNumber }: { whatsappNumber: string }) {
  const id = useId();
  const [use, setUse] = useState<string>(uses[0]);
  const [budget, setBudget] = useState<string>(budgets[1]);
  const [brand, setBrand] = useState<string>(brandOptions[0]);
  const [condition, setCondition] = useState<string>(conditions[0]);

  const message = [
    "Hello Coral Technologies, I'm looking for a laptop.",
    `Use: ${use}`,
    `Budget: ${budget}`,
    `Brand: ${brand}`,
    `Condition: ${condition}`,
    "What do you have in stock?",
  ].join("\n");

  return (
    <form
      action={buildWhatsAppUrl(whatsappNumber)}
      onSubmit={(e) => {
        e.preventDefault();
        window.open(buildWhatsAppUrl(whatsappNumber, message), "_blank", "noopener");
      }}
      className="rounded-2xl bg-surface p-5 text-ink shadow-[0_24px_60px_-20px_rgb(0_0_0/0.45)] sm:p-6"
    >
      <h2 className="font-wide text-lg font-bold text-brand-navy">
        Tell us what you need
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        We&apos;ll reply on WhatsApp with laptops in stock that match.
      </p>

      <div className="mt-5 grid gap-4">
        <Choice
          id={`${id}-use`}
          label="I'll mainly use it for"
          value={use}
          onChange={setUse}
          options={uses}
        />
        <Choice
          id={`${id}-budget`}
          label="My budget"
          value={budget}
          onChange={setBudget}
          options={budgets}
        />
        <div className="grid grid-cols-2 gap-3">
          <Choice
            id={`${id}-brand`}
            label="Brand"
            value={brand}
            onChange={setBrand}
            options={brandOptions}
          />
          <Choice
            id={`${id}-condition`}
            label="Condition"
            value={condition}
            onChange={setCondition}
            options={conditions}
          />
        </div>
      </div>

      <button
        type="submit"
        className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-whatsapp font-semibold text-white transition-colors hover:bg-whatsapp-hover"
      >
        <WhatsAppIcon />
        Send request on WhatsApp
      </button>
    </form>
  );
}

function Choice({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
