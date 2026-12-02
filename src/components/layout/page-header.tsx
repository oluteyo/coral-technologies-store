import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";

/** Title band at the top of inner pages, with a breadcrumb trail. */
export function PageHeader({
  title,
  description,
  crumbs = [],
}: {
  title: string;
  description?: ReactNode;
  crumbs?: { href: string; label: string }[];
}) {
  return (
    <div className="border-b border-line/80 bg-mist/70 backdrop-blur">
      <Container className="py-7 sm:py-10">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-subtle">
            <li>
              <Link prefetch href="/" className="hover:text-brand-blue hover:underline">
                Home
              </Link>
            </li>
            {crumbs.map((c) => (
              <li key={c.href} className="flex items-center gap-1.5">
                <span aria-hidden="true">/</span>
                <Link prefetch href={c.href} className="hover:text-brand-blue hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="mt-3 font-wider text-3xl font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-ink-muted sm:text-lg">{description}</p>
        ) : null}
      </Container>
    </div>
  );
}
