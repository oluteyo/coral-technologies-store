import Image from "next/image";
import type { ReactNode } from "react";

/** Centered card used by the login and set-password pages. */
export function AuthCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3">
          <Image src="/brand/coral-logo-512.webp" alt="" width={44} height={44} className="rounded-full bg-white" />
          <div>
            <p className="font-wider text-lg leading-none font-extrabold text-brand-red">CORAL</p>
            <p className="font-wide text-xs font-bold tracking-wide text-brand-blue">SHOP ADMIN</p>
          </div>
        </div>
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <h1 className="font-wide text-xl font-extrabold text-brand-navy">{title}</h1>
          {description ? <p className="mt-1 text-sm text-ink-muted">{description}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
