import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

/** Section title with an optional one-line description and a "See all" link. */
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
    <div className="flex items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h2 id={id} className="font-wider text-[1.4rem] leading-tight font-extrabold text-ink sm:text-[1.75rem]">
          {title}
        </h2>
        {description ? <p className="mt-1.5 text-sm text-ink-muted sm:text-base">{description}</p> : null}
      </div>
      {link ? (
        <Link
          href={link.href}
          className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-ink underline-offset-4 hover:underline"
        >
          {link.label}
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
