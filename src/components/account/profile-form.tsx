"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProfile } from "@/app/actions/account";
import { buttonClasses } from "@/components/ui/button";

export function ProfileForm({ name, phone, email }: { name: string; phone: string; email: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const input = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20";

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => {
          const r = await saveProfile({ name: f.get("name"), phone: f.get("phone") });
          setErrors(r.ok ? {} : (r.fieldErrors ?? {}));
          setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.message });
          if (r.ok) router.refresh();
        });
      }}
    >
      <label className="block text-sm font-medium text-ink">
        Name
        <input name="name" defaultValue={name} autoComplete="name" maxLength={100} aria-invalid={errors.name ? true : undefined} className={`${input} mt-1.5`} />
        {errors.name ? <span className="mt-1 block text-sm text-brand-red">{errors.name}</span> : null}
      </label>
      <label className="block text-sm font-medium text-ink">
        Mobile number
        <input name="phone" type="tel" defaultValue={phone} autoComplete="tel" placeholder="0712 345 678" aria-invalid={errors.phone ? true : undefined} className={`${input} mt-1.5`} />
        {errors.phone ? <span className="mt-1 block text-sm text-brand-red">{errors.phone}</span> : <span className="mt-1 block text-xs font-normal text-ink-subtle">Filled in for you at checkout.</span>}
      </label>
      <p className="text-sm text-ink-muted sm:col-span-2">Email: {email}</p>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className={buttonClasses("dark", "md")}>
          {pending ? "Saving…" : "Save details"}
        </button>
        {msg ? (
          <p role="status" className={`text-sm ${msg.ok ? "text-whatsapp" : "text-brand-red"}`}>
            {msg.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
