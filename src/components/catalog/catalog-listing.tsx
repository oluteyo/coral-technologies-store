import Link from "next/link";
import { X } from "lucide-react";
import {
  filtersToQuery,
  parseFilters,
  features,
  ordinal,
  processorFamilies,
  storageTypes,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import { majorBrands } from "@/config/catalog";
import { findDepartment, type Department } from "@/config/departments";
import {
  conditionLabels,
  formatKes,
  formatStorage,
} from "@/lib/catalog/format";
import {
  getFacetOptions,
  listProducts,
  type CatalogScope,
} from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { CatalogueEmpty } from "./catalogue-empty";
import { FiltersPanel } from "./filters-panel";
import { ProductGrid } from "./product-card";
import { SortSelect } from "./sort-select";

const FORM_ID = "catalog-filters";

/**
 * Filters + sorted product grid + pagination, shared by /shop, brand pages
 * and category pages. `scope` fixes the brand or category for that page.
 */
export async function CatalogListing({
  searchParams,
  path,
  scope = {},
  subject,
  brandName,
  noun,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  path: string;
  scope?: CatalogScope;
  subject?: string;
  /** On a brand page: lets an empty brand invite a request. */
  brandName?: string;
  /** "laptop" (default) or "phone", for the empty-section messages. */
  noun?: string;
}) {
  const filters = parseFilters(await searchParams);
  const [{ items, total, pageCount }, facets, settings] = await Promise.all([
    listProducts(filters, scope),
    getFacetOptions(scope),
    getStoreSettings(),
  ]);

  const department = scope.department
    ? findDepartment(scope.department)
    : undefined;
  const chips = activeChips(filters, department);
  const page = Math.min(filters.page, pageCount);

  // Nothing listed at all in this section yet.
  if (total === 0 && chips.length === 0 && !filters.q) {
    return (
      <CatalogueEmpty
        whatsappNumber={settings.whatsappNumber}
        subject={subject}
        brand={brandName}
        noun={noun}
      />
    );
  }

  const aside = (
    <div className="flex items-center justify-between gap-4 md:justify-end">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {filters.q ? (
          <>
            {total} result{total === 1 ? "" : "s"} for{" "}
            <strong className="text-ink">&ldquo;{filters.q}&rdquo;</strong>
          </>
        ) : (
          <>
            {total} product{total === 1 ? "" : "s"}
          </>
        )}
      </p>
      <SortSelect key={filters.sort} formId={FORM_ID} value={filters.sort} />
    </div>
  );

  return (
    <div>
      <FiltersPanel
        formId={FORM_ID}
        action={path}
        filters={filters}
        facets={facets}
        scope={scope}
        activeCount={chips.length}
        aside={aside}
      />

      <div className="min-w-0">
        {chips.length ? (
          <ul
            className="mt-4 flex flex-wrap items-center gap-2"
            aria-label="Active filters"
          >
            {chips.map((chip) => (
              <li key={chip.key}>
                <Link
                  prefetch
                  href={`${path}${filtersToQuery({ ...chip.without, page: 1 })}`}
                  scroll={false}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-mist px-3 text-sm font-medium text-ink hover:bg-fog"
                  aria-label={`Remove filter: ${chip.label}`}
                >
                  {chip.label}
                  <X className="size-3.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
            {chips.some((c) => c.key !== "q") ? (
              <li>
                <Link
                  href={
                    filters.q
                      ? `${path}?q=${encodeURIComponent(filters.q)}`
                      : path
                  }
                  scroll={false}
                  className="px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-brand-blue"
                >
                  Reset all
                </Link>
              </li>
            ) : null}
          </ul>
        ) : null}

        <div className="mt-6">
          {items.length ? (
            <ProductGrid products={items} whatsappNumber={settings.whatsappNumber} />
          ) : (
            <CatalogueEmpty
              whatsappNumber={settings.whatsappNumber}
              subject={subject}
              noun={noun}
              query={chips.length === 1 && filters.q ? filters.q : undefined}
              noMatches={!(chips.length === 1 && filters.q)}
            />
          )}
        </div>

        {pageCount > 1 ? (
          <nav
            aria-label="Pages"
            className="mt-10 flex items-center justify-center gap-2"
          >
            {page > 1 ? (
              <Link
                prefetch
                href={`${path}${filtersToQuery({ ...filters, page: page - 1 })}`}
                className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink hover:border-ink"
              >
                Previous
              </Link>
            ) : null}
            <span className="px-3 text-sm text-ink-muted">
              Page {page} of {pageCount}
            </span>
            {page < pageCount ? (
              <Link
                prefetch
                href={`${path}${filtersToQuery({ ...filters, page: page + 1 })}`}
                className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink hover:border-ink"
              >
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </div>
  );
}

/** One removable chip per active filter value. */
function activeChips(f: CatalogFilters, department?: Department) {
  const chips: { key: string; label: string; without: CatalogFilters }[] = [];
  const drop = <K extends keyof CatalogFilters>(
    key: K,
    value: CatalogFilters[K],
  ) => ({ ...f, [key]: value });

  if (f.q)
    chips.push({ key: "q", label: `"${f.q}"`, without: drop("q", undefined) });
  if (f.inStock)
    chips.push({
      key: "stock",
      label: "In stock",
      without: drop("inStock", false),
    });
  for (const b of f.brand)
    chips.push({
      key: `b-${b}`,
      label:
        majorBrands.find((m) => m.match === b)?.name ??
        b[0].toUpperCase() + b.slice(1),
      without: drop(
        "brand",
        f.brand.filter((x) => x !== b),
      ),
    });
  for (const c of f.category)
    chips.push({
      key: `cat-${c}`,
      label: c.replaceAll("-", " "),
      without: drop(
        "category",
        f.category.filter((x) => x !== c),
      ),
    });
  for (const c of f.condition)
    chips.push({
      key: `c-${c}`,
      label: conditionLabels[c],
      without: drop(
        "condition",
        f.condition.filter((x) => x !== c),
      ),
    });
  for (const p of f.processor)
    chips.push({
      key: `p-${p}`,
      label: processorFamilies[p].label,
      without: drop(
        "processor",
        f.processor.filter((x) => x !== p),
      ),
    });
  for (const r of f.ram)
    chips.push({
      key: `r-${r}`,
      label: `${r} GB RAM`,
      without: drop(
        "ram",
        f.ram.filter((x) => x !== r),
      ),
    });
  for (const s of f.storage)
    chips.push({
      key: `s-${s}`,
      label: `${formatStorage(s)} storage`,
      without: drop(
        "storage",
        f.storage.filter((x) => x !== s),
      ),
    });
  for (const g of f.gen)
    chips.push({
      key: `g-${g}`,
      label: `${ordinal(g)} Gen`,
      without: drop(
        "gen",
        f.gen.filter((x) => x !== g),
      ),
    });
  for (const t of f.storageType)
    chips.push({
      key: `t-${t}`,
      label: storageTypes[t],
      without: drop(
        "storageType",
        f.storageType.filter((x) => x !== t),
      ),
    });
  for (const x of f.feature)
    chips.push({
      key: `f-${x}`,
      label: features[x],
      without: drop(
        "feature",
        f.feature.filter((y) => y !== x),
      ),
    });
  if (f.min !== undefined)
    chips.push({
      key: "min",
      label: `From ${formatKes(f.min)}`,
      without: drop("min", undefined),
    });
  if (f.max !== undefined)
    chips.push({
      key: "max",
      label: `Up to ${formatKes(f.max)}`,
      without: drop("max", undefined),
    });
  if (f.warranty)
    chips.push({
      key: "warranty",
      label: "Warranty included",
      without: drop("warranty", false),
    });
  if (f.battery !== undefined)
    chips.push({
      key: "battery",
      label: `Battery ${f.battery}%+`,
      without: drop("battery", undefined),
    });
  const facetLabels = new Map(
    (department?.facets ?? []).flatMap((x) =>
      typeof x === "object" ? [[x.attr, x] as const] : [],
    ),
  );
  for (const [key, values] of Object.entries(f.attr)) {
    const def = facetLabels.get(key);
    if (!def) continue; // not a filter on this page
    for (const v of values) {
      const label =
        v === "true"
          ? `${def.label}: Yes`
          : v === "false"
            ? `${def.label}: No`
            : `${v}${def.unit ?? ""}`;
      const rest = values.filter((x) => x !== v);
      const attr = { ...f.attr };
      if (rest.length) attr[key] = rest;
      else delete attr[key];
      chips.push({ key: `a-${key}-${v}`, label, without: { ...f, attr } });
    }
  }
  return chips;
}
