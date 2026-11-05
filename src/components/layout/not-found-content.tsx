import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SearchForm } from "@/components/layout/search-form";

/** Body of the "page doesn't exist" screen, shared by the shop and the root fallback. */
export function NotFoundContent() {
  return (
    <Container className="flex flex-1 flex-col items-start justify-center py-16 sm:py-24">
      <p className="font-wider text-6xl font-extrabold text-brand-blue-soft sm:text-8xl">404</p>
      <h1 className="mt-4 font-wide text-2xl font-extrabold text-brand-navy sm:text-3xl">
        This page doesn&apos;t exist
      </h1>
      <p className="mt-2 max-w-md text-ink-muted">
        The link may be old or mistyped. Search for what you need, or go back to
        the homepage.
      </p>
      <SearchForm id="notfound-search" className="mt-6 w-full max-w-md" />
      <Link href="/" className={buttonClasses("secondary", "md", "mt-4")}>
        Go to the homepage
      </Link>
    </Container>
  );
}
