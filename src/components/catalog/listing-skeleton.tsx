/** Placeholder shown for a moment while filtered results stream in. */
export function ListingSkeleton() {
  return (
    <div className="skeleton-delayed" aria-busy="true" aria-label="Loading products">
      <div className="flex gap-2">
        {[7, 5, 5, 4].map((w, i) => (
          <div key={i} className="h-10 animate-pulse rounded-full bg-mist" style={{ width: `${w}rem` }} />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className="aspect-square animate-pulse rounded-lg bg-mist" />
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-mist" />
            <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-mist" />
          </div>
        ))}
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
          <div className="h-4 w-40 animate-pulse rounded bg-surface" />
          <div className="mt-4 h-9 w-64 animate-pulse rounded-lg bg-surface" />
          <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-surface" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <ListingSkeleton />
      </div>
    </div>
  );
}
