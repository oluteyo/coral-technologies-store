import Link from "next/link";
import { Suspense } from "react";
import { CatalogListing } from "@/components/catalog/catalog-listing";
import { ListingSkeleton } from "@/components/catalog/listing-skeleton";
import { ProductImage } from "@/components/catalog/product-image";
import { Container } from "@/components/ui/container";
import { departmentHref, type Department, type Subcategory } from "@/config/departments";
import { getDepartmentMedia, getDepartmentSummaries } from "@/server/catalog";

/**
 * A department landing page (e.g. /laptops) or one of its sections
 * (/laptops/macbooks): breadcrumb and title, the photo uploaded for the
 * category in Admin → Website (if any), sections with real counts, brands,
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
  const [summaries, media] = await Promise.all([getDepartmentSummaries(), getDepartmentMedia()]);
  const summary = summaries.find((s) => s.slug === d.slug);
  const photo = media[d.slug];
  const path = departmentHref(d.slug, sub?.slug);
  const brandCounts = new Map((summary?.brands ?? []).map((b) => [b.match, b.count]));
  const extraBrands = (summary?.brands ?? []).filter((b) => !d.brands.some((x) => x.match === b.match));
  const brands = [...d.brands, ...extraBrands];

  return (
    <>
      <section>
        <Container className={`grid items-center gap-6 pt-5 pb-2 sm:pt-8 ${photo ? "md:grid-cols-[1.4fr_1fr]" : ""}`}>
          <div>
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
                <li>
                  <Link prefetch href="/" className="hover:text-ink hover:underline">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link prefetch href={departmentHref(d.slug)} aria-current={sub ? undefined : "page"} className="hover:text-ink hover:underline">
                    {d.name}
                  </Link>
                </li>
                {sub ? (
                  <>
                    <li aria-hidden="true">/</li>
                    <li>
                      <Link prefetch href={path} aria-current="page" className="hover:text-ink hover:underline">
                        {sub.name}
                      </Link>
                    </li>
                  </>
                ) : null}
              </ol>
            </nav>
            <h1 className="mt-3 font-wider text-3xl leading-tight font-extrabold text-ink sm:text-[2.6rem]">
              {sub ? sub.name : d.title}
            </h1>
            <p className="mt-3 max-w-2xl text-ink-muted">{sub ? `${sub.blurb}. ${d.description}` : d.description}</p>
            {summary?.count ? (
              <p className="mt-4 text-sm font-medium text-ink">
                {summary.count} {summary.count === 1 ? d.noun : `${d.noun}s`} listed
              </p>
            ) : null}
          </div>
          {photo ? (
            <div className="relative hidden aspect-[16/9] overflow-hidden rounded-lg bg-mist md:block">
              <ProductImage baseUrl={photo.baseUrl} publicId={photo.publicId} alt={photo.alt} sizes="(min-width: 1024px) 30vw, 40vw" className="!object-cover" />
            </div>
          ) : null}
        </Container>
      </section>

      <Container className="pt-5">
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
                className="rounded-full bg-mist px-3 py-1.5 text-sm font-medium text-ink hover:bg-fog"
              >
                {b.name}
                {brandCounts.get(b.match) ? <span className="ml-1 text-ink-subtle">{brandCounts.get(b.match)}</span> : null}
              </Link>
            ))}
          </div>
        ) : null}
      </Container>

      <Container className="pt-8 pb-12 sm:pb-16">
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
    active ? "border-ink-fixed bg-ink-fixed text-white" : "border-line bg-surface text-ink hover:border-ink"
  }`;
