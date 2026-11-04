/** Placeholder shown for a moment while filtered results stream in. */
export function ListingSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_1fr] lg:gap-10" aria-busy="true" aria-label="Loading products">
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
