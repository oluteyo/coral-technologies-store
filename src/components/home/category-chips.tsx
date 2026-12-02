import Link from "next/link";
import { Container } from "@/components/ui/container";
import { departmentHref, departments } from "@/config/departments";
import type { DepartmentSummary } from "@/server/catalog";

/** A compact, scroll-safe shortcut row matching the homepage storefront layout. */
export function CategoryChips({ summaries }: { summaries: DepartmentSummary[] }) {
  const visible = departments.filter((department) => summaries.find((summary) => summary.slug === department.slug)?.count);
  if (visible.length === 0) return null;

  return (
    <nav aria-label="Shop categories" className="pt-5 sm:pt-6">
      <Container>
        <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visible.map((department) => (
            <li key={department.slug} className="shrink-0">
              <Link
                href={departmentHref(department.slug)}
                className="inline-flex min-h-10 items-center rounded-full border border-line/80 bg-surface/80 px-4 text-sm font-semibold text-ink shadow-card backdrop-blur transition-colors hover:border-brand-red hover:bg-brand-red-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
              >
                {department.name}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}
