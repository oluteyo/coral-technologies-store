"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** The theme actually in effect right now, read straight off <html>. */
export function getTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

/** Applies a theme and remembers the visitor's choice for next time. */
export function setTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem("coral-theme", theme);
  } catch {
    // Private browsing or storage disabled: the choice still applies to this page view.
  }
}

export function toggleTheme() {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

// Unknown on the server (and until hydration catches up) — callers show a
// placeholder then, so the server-rendered markup never shows the wrong icon.
function getServerSnapshot(): Theme | null {
  return null;
}

/** The current theme, or `null` until hydration catches up with the inline script. */
export function useTheme(): Theme | null {
  return useSyncExternalStore(subscribe, getTheme, getServerSnapshot);
}
