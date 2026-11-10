import Link from "next/link";
import { departmentHref, departments } from "@/config/departments";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { DepartmentSummary } from "@/server/catalog";
import { DeptVisual, deptTint } from "./dept-visual";

/**
 * "Shop popular categories": the eight departments. A balanced 4 × 2 grid
 * on large screens; on phones a row of cards that scrolls sideways.
 */
export function DepartmentTiles({ summaries }: { summaries: DepartmentSummary[] }) {
  return (
    <section aria-labelledby="departments-heading" className="py-12 sm:py-16">
      <Container>
        <SectionHeading id="departments-heading" title="Shop popular categories" link={{ href: "/shop", label: "See all products" }} />
        <ul className="rail -mx-4 mt-6 auto-cols-[42%] gap-3 px-4 xs:auto-cols-[34%] sm:mx-0 sm:mt-8 sm:grid-flow-row sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0">
          {departments.map((d) => {
            const s = summaries.find((x) => x.slug === d.slug);
            return (
              <li key={d.slug}>
                <Link
                  prefetch
                  href={departmentHref(d.slug)}
                  className={`group flex h-full flex-col overflow-hidden rounded-xl ${deptTint[d.slug]} transition-shadow hover:shadow-[var(--shadow-lift)]`}
                >
                  <span className="px-4 pt-4 sm:px-5 sm:pt-5">
                    <span className="block font-wide text-[0.95rem] leading-tight font-bold text-brand-navy-deep sm:text-lg">{d.name}</span>
                    <span className="mt-1 hidden text-sm text-ink-muted sm:block">{d.blurb}</span>
                  </span>
                  <span className="relative mt-2 block aspect-[4/3] transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none">
                    <DeptVisual
                      image={s?.image ?? null}
                      kind={d.kinds[0]}
                      name={d.name}
                      sizes="(min-width: 640px) 25vw, 42vw"
                      className="p-4"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
