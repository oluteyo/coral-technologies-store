"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { HeaderIconLabel, headerIconClass } from "./header-icon";

type Theme = "light" | "dark";

function getSnapshot(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

// Unknown on the server (and until hydration catches up) — a placeholder
// renders then, so the server-rendered button never shows the wrong icon.
function getServerSnapshot(): Theme | null {
  return null;
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/**
 * Switches the storefront between light and dark. It starts by following the
 * visitor's device (set by the inline script in the root layout, before the
 * page paints); once they use this button, their choice is remembered in
 * this browser.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = () => {
    const next: Theme = getSnapshot() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("coral-theme", next);
    } catch {
      // Private browsing or storage disabled: the toggle still works for this page view.
    }
  };

  if (theme === null) {
    return <span className={`${headerIconClass} ${className}`} aria-hidden="true" />;
  }

  return (
    <button
      type="button"
      onClick={toggle}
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
