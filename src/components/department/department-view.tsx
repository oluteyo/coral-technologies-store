import Link from "next/link";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { DeptVisual, deptTint } from "@/components/home/dept-visual";
import { Container } from "@/components/ui/container";
import { departmentHref, type Department, type Subcategory } from "@/config/departments";
import { getDepartmentSummaries } from "@/server/catalog";

/**
 * A department landing page (e.g. /laptops) or one of its sections
 * (/laptops/macbooks): its own banner, sections with real counts, brands,
 * then the products with the department's own filters.
 */
export async function DepartmentView({
  department: d,
  sub,
  searchParams,
}: {
  department: Department;
  sub?: Subcategory;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const summary = (await getDepartmentSummaries()).find((s) => s.slug === d.slug);
  const path = departmentHref(d.slug, sub?.slug);
  const brandCounts = new Map((summary?.brands ?? []).map((b) => [b.match, b.count]));
  const extraBrands = (summary?.brands ?? []).filter((b) => !d.brands.some((x) => x.match === b.match));
  const brands = [...d.brands, ...extraBrands];

  return (
    <>
      <section className={`${deptTint[d.slug]} border-b border-line`}>
        <Container className="grid items-center gap-6 py-6 sm:py-8 md:grid-cols-[1.5fr_1fr] lg:py-10">
          <div>
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
                <li>
                  <Link prefetch href="/" className="hover:text-brand-blue hover:underline">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link prefetch href={departmentHref(d.slug)} aria-current={sub ? undefined : "page"} className="hover:text-brand-blue hover:underline">
                    {d.name}
                  </Link>
                </li>
                {sub ? (
                  <>
                    <li aria-hidden="true">/</li>
                    <li>
                      <Link prefetch href={path} aria-current="page" className="hover:text-brand-blue hover:underline">
                        {sub.name}
                      </Link>
                    </li>
                  </>
                ) : null}
              </ol>
            </nav>
            <h1 className="mt-3 font-wider text-3xl leading-tight font-extrabold text-brand-navy-deep sm:text-[2.6rem]">
              {sub ? sub.name : d.title}
            </h1>
            <p className="mt-3 max-w-2xl text-ink-muted sm:text-lg">{sub ? `${sub.blurb}. ${d.description}` : d.description}</p>
            {summary?.count ? (
              <p className="mt-4 text-sm font-medium text-brand-navy">
                {summary.count} {summary.count === 1 ? d.noun : `${d.noun}s`} listed
              </p>
            ) : null}
          </div>
          <div className="relative hidden h-48 md:block lg:h-56">
            <DeptVisual image={summary?.image ?? null} kind={d.kinds[0]} name={d.name} sizes="(min-width: 1024px) 30vw, 40vw" className="p-2" />
          </div>
        </Container>
      </section>

      <Container className="pt-6 sm:pt-8">
        <h2 className="sr-only">Sections</h2>
        <ul className="rail -mx-4 auto-cols-max gap-2 px-4 pb-1 sm:mx-0 sm:flex sm:flex-wrap sm:px-0">
          <li>
            <Link
              prefetch
              href={departmentHref(d.slug)}
              aria-current={!sub ? "page" : undefined}
              className={pill(!sub)}
            >
              All {d.name.toLowerCase().replace(/^all-in-one/, "All-in-One")}
              {summary ? <span className="ml-1.5 opacity-70">{summary.count}</span> : null}
            </Link>
          </li>
          {d.subcategories.map((s) => {
            const n = summary?.subCounts[s.slug] ?? 0;
            const active = sub?.slug === s.slug;
            return (
              <li key={s.slug}>
                <Link prefetch href={departmentHref(d.slug, s.slug)} aria-current={active ? "page" : undefined} className={pill(active)}>
                  {s.name}
                  <span className="ml-1.5 opacity-70">{n}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {!sub ? (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-ink-subtle">Popular brands:</span>
            {brands.slice(0, 10).map((b) => (
              <Link
                key={b.match}
                href={`${path}?brand=${encodeURIComponent(b.match)}`}
                scroll={false}
                className="rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-brand-navy hover:border-brand-navy"
              >
                {b.name}
                {brandCounts.get(b.match) ? <span className="ml-1 text-ink-subtle">{brandCounts.get(b.match)}</span> : null}
              </Link>
            ))}
          </div>
        ) : null}
      </Container>

      <Container className="py-8 sm:py-10">
        <Suspense fallback={<ListingSkeleton />}>
          <CatalogListing
            searchParams={searchParams}
            path={path}
            scope={{ department: d.slug, sub: sub?.slug, kind: d.kinds[0] }}
            subject={sub ? sub.name : d.name}
            brandName={sub?.brand}
            noun={d.noun}
          />
        </Suspense>
      </Container>
    </>
  );
}

const pill = (active: boolean) =>
  `flex h-10 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
    active ? "border-brand-navy-deep bg-brand-navy-deep text-white" : "border-line bg-surface text-brand-navy hover:border-brand-navy"
  }`;
