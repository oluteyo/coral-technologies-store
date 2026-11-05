"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

/**
 * Shown if a page fails to load (for example the database is briefly
 * unreachable). It never shows technical details to customers.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="flex flex-1 flex-col items-start justify-center py-16 sm:py-24">
      <h1 className="font-wide text-2xl font-extrabold text-brand-navy sm:text-3xl">
        This page didn&apos;t load
      </h1>
      <p className="mt-2 max-w-md text-ink-muted">
        Something went wrong on our side. Try again, or contact the shop on
        WhatsApp or by phone while we fix it.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClasses("primary", "md")}>
          Try again
        </button>
        <Link href="/contact" className={buttonClasses("secondary", "md")}>
          Contact the shop
        </Link>
      </div>
    </Container>
  );
}
