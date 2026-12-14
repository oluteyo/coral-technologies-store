import Link from "next/link";
import { departmentHref, findDepartment, type DepartmentSlug } from "@/config/departments";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { DepartmentSummary } from "@/server/catalog";

/**
 * "Shop by brand": laptop and smartphone brands, then any other brand that
 * actually has products listed, under the department it's listed in.
 * Brand names are set in type (no logos are used).
 */
export function BrandShowcase({ summaries }: { summaries: DepartmentSummary[] }) {
  const groups: { slug: DepartmentSlug; title: string }[] = [
    { slug: "laptops", title: "Laptop brands" },
    { slug: "smartphones", title: "Smartphone brands" },
  ];
  const others = summaries
    .filter((s) => s.slug !== "laptops" && s.slug !== "smartphones")
    .flatMap((s) => s.brands.filter((b) => b.count > 0).map((b) => ({ ...b, dept: s.slug })));

  return (
    <section aria-labelledby="brands-heading" className="pt-12 sm:pt-16">
      <Container>
        <SectionHeading id="brands-heading" title="Shop by brand" link={{ href: "/brands", label: "All brands" }} />
        <div className="mt-6 grid gap-8 sm:mt-8 lg:grid-cols-2">
          {groups.map((g) => {
            const d = findDepartment(g.slug)!;
            const counts = summaries.find((s) => s.slug === g.slug)?.brands ?? [];
            return (
              <div key={g.slug}>
                <h3 className="text-sm font-semibold text-ink-subtle">{g.title}</h3>
                {/* flex-wrap with a fixed tile width, not a fixed-column grid:
                    a brand count that isn't a multiple of the column count
                    (7 brands in 3 or 4 columns) left a grid's last row with
                    an empty-looking gap next to a single stretched tile.
                    Wrapping tiles left-align that last item at its normal
                    size instead. */}
                <ul className="mt-3 flex flex-wrap gap-2">
                  {d.brands.map((b) => {
                    const n = counts.find((c) => c.match === b.match)?.count ?? 0;
                    return (
                      <li key={b.match} className="w-[calc((100%-2*0.5rem)/3)] sm:w-[calc((100%-3*0.5rem)/4)]">
                        <Link
                          href={`${departmentHref(g.slug)}?brand=${b.match}`}
                          className="flex h-20 flex-col items-center justify-center rounded-lg bg-mist px-2 text-center transition-colors hover:bg-fog"
                        >
                          <span className="font-wider text-base font-extrabold tracking-tight text-ink sm:text-lg">{b.name}</span>
                          <span className="mt-0.5 text-[0.7rem] text-ink-subtle">{n ? `${n} listed` : "Ask us"}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
        {others.length ? (
          <div className="mt-8">
            <h3 className="text-sm font-semibold text-ink-subtle">More brands in the shop</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {others.map((b) => (
                <li key={`${b.dept}-${b.match}`}>
                  <Link
                    href={`${departmentHref(b.dept)}?brand=${encodeURIComponent(b.match)}`}
                    className="block rounded-full border border-line px-4 py-2 text-sm font-medium text-ink hover:border-brand-navy"
                  >
                    {b.name} <span className="text-ink-subtle">· {findDepartment(b.dept)?.short}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
