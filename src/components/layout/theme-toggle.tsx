"use client";

import { Moon, Sun } from "lucide-react";
import { toggleTheme, useTheme } from "@/lib/theme/store";
import { HeaderIconLabel, headerIconClass } from "./header-icon";

/**
 * Switches the storefront between light and dark. It starts by following the
 * visitor's device (set by the inline script in the root layout, before the
 * page paints); once they use this button, their choice is remembered in
 * this browser.
 *
 * Hidden on phones — a header icon for four things (WhatsApp, this, wishlist,
 * cart) is one too many at that width — where the same switch lives in the
 * menu instead (see MobileMenu).
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();

  if (theme === null) {
    return <span className={`${headerIconClass} ${className}`} aria-hidden="true" />;
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className={`${headerIconClass} ${className}`}
    >
      <HeaderIconLabel
        icon={theme === "dark" ? <Sun className="size-[1.35rem]" aria-hidden="true" /> : <Moon className="size-[1.35rem]" aria-hidden="true" />}
        label="Theme"
      />
    </button>
  );
}
