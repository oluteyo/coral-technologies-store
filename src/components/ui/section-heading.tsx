import Link from "next/link";
import type { ReactNode } from "react";

/** Consistent section title with an optional description and side link. */
export function SectionHeading({
  id,
  title,
  description,
  link,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h2
          id={id}
          className="font-wide text-2xl font-extrabold text-brand-navy sm:text-[1.9rem]"
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-ink-muted">{description}</p>
        ) : null}
      </div>
      {link ? (
        <Link
          href={link.href}
          className="shrink-0 text-sm font-semibold text-brand-blue hover:underline"
        >
          {link.label}
        </Link>
      ) : null}
    </div>
  );
}
