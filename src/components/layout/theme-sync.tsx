"use client";

import { useLayoutEffect } from "react";

/**
 * Re-applies the resolved theme (saved choice, else the device's setting) on
 * mount. The root layout's inline script already does this before first
 * paint, but that only runs on a full page load — this covers a client-side
 * navigation back into the storefront from /admin, which clears data-theme.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem("coral-theme");
      const theme = saved === "light" || saved === "dark" ? saved : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", theme);
    } catch {
      // Storage/matchMedia unavailable: leave whatever's already set.
    }
  }, []);
  return null;
}
