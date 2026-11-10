"use client";

import { useEffect } from "react";

/**
 * Page changes cross-fade using the browser's View Transitions. If the tab is
 * hidden while a fade is starting (the customer switched tabs), the browser
 * cancels the fade and reports "Transition was aborted". The page still
 * changes correctly, just without the fade, so that one message is ignored
 * here instead of showing up as an error. Every other error is untouched.
 */
export function ViewTransitionGuard() {
  useEffect(() => {
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as { name?: string; message?: string } | undefined;
      if (r?.name === "InvalidStateError" && /transition was aborted|skipped/i.test(r.message ?? "")) e.preventDefault();
      if (r?.name === "AbortError" && /transition/i.test(r.message ?? "")) e.preventDefault();
    };
    window.addEventListener("unhandledrejection", onRejection);
    return () => window.removeEventListener("unhandledrejection", onRejection);
  }, []);
  return null;
}
