import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { departmentHref, findDepartment, type DepartmentSlug } from "@/config/departments";
import type { DepartmentSummary } from "@/server/catalog";

/**
 * A department's collections (e.g. Business laptops, MacBooks) as cards with
 * real product counts. Only collections that have products are shown; with
 * none, the section is left out.
 */
export function Collections({
  slug,
  title,
  summaries,
}: {
  slug: DepartmentSlug;
  title: string;
  summaries: DepartmentSummary[];
}) {
  const d = findDepartment(slug)!;
  const counts = summaries.find((s) => s.slug === slug)?.subCounts ?? {};
  const shown = d.subcategories.filter((s) => (counts[s.slug] ?? 0) > 0);
  if (!shown.length) return null;
  return (
    <section aria-labelledby={`${slug}-collections`} className="pt-12 sm:pt-16">
      <Container>
        <SectionHeading id={`${slug}-collections`} title={title} link={{ href: departmentHref(slug), label: `All ${d.name.toLowerCase()}` }} />
        <ul className="rail -mx-4 mt-5 auto-cols-[70%] gap-3 px-4 xs:auto-cols-[46%] sm:mx-0 sm:grid-flow-row sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {shown.slice(0, 8).map((s) => (
            <li key={s.slug}>
              <Link
                prefetch
                href={departmentHref(slug, s.slug)}
                className="group flex h-full flex-col rounded-lg bg-mist p-5 transition-colors hover:bg-fog"
              >
                <span className="font-bold text-ink">{s.name}</span>
                <span className="mt-1 text-sm text-ink-muted">{s.blurb}</span>
                <span className="mt-auto flex items-center justify-between pt-5 text-sm">
                  <span className="tabular text-ink-subtle">
                    {counts[s.slug]} {counts[s.slug] === 1 ? "product" : "products"}
                  </span>
                  <ArrowRight className="size-4 text-ink transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
