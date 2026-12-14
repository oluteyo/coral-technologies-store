import type { ReactNode } from "react";

/** Icon with a small label under it on large screens (account, wishlist, cart). */
export function HeaderIconLabel({ icon, label, badge }: { icon: ReactNode; label: string; badge?: ReactNode }) {
  return (
    <>
      <span className="relative">
        {icon}
        {badge}
      </span>
      <span className="hidden text-[0.7rem] leading-none font-medium xl:block">{label}</span>
    </>
  );
}

export const headerIconClass =
  "relative flex h-12 min-w-11 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 text-ink hover:bg-mist sm:px-2";

/**
 * Same icon, for the burgundy/orange main header (always a dark/coloured
 * background): white instead of text-ink, which would be unreadable there.
 */
export const headerIconClassLight =
  "relative flex h-12 min-w-11 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 text-white hover:bg-white/15 sm:px-2";

export const badgeClass =
  "tabular absolute -top-1.5 -right-2 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full px-1 text-[0.65rem] font-bold text-white";
