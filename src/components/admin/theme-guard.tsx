"use client";

import { useLayoutEffect } from "react";

/**
 * Admin keeps its own fixed look regardless of the storefront's dark theme.
 * The root layout's inline script already leaves data-theme unset for /admin
 * on a fresh load; this undoes it too in case a client-side navigation from
 * the storefront (where dark mode may be on) lands here without a full
 * reload.
 */
export function AdminThemeGuard() {
  useLayoutEffect(() => {
    document.documentElement.removeAttribute("data-theme");
  }, []);
  return null;
}
