/** Placeholder shown for a moment while filtered results stream in. */
export function ListingSkeleton() {
  return (
    <div className="skeleton-delayed grid gap-6 lg:grid-cols-[15rem_1fr] lg:gap-10" aria-busy="true" aria-label="Loading products">
      <div className="h-14 animate-pulse rounded-xl bg-mist lg:h-96" />
      <div>
        <div className="h-10 w-48 animate-pulse rounded-lg bg-mist" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-mist" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Placeholder for a whole brand or category page: header band, then products. */
export function CollectionSkeleton() {
  return (
    <div className="skeleton-delayed" aria-busy="true" aria-label="Loading">
      <div className="border-b border-line bg-mist">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <div className="h-4 w-40 animate-pulse rounded bg-white" />
          <div className="mt-4 h-9 w-64 animate-pulse rounded-lg bg-white" />
          <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-white" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <ListingSkeleton />
      </div>
    </div>
  );
}
