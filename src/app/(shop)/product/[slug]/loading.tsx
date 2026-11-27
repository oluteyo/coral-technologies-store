import { Container } from "@/components/ui/container";

/**
 * Shown while a product page loads. It has the same shape as the real page
 * (title band, then photo and details side by side), so nothing jumps when
 * the product appears. It only becomes visible if loading takes a moment
 * (`skeleton-delayed`), so quick page changes don't flash grey boxes.
 */
export default function Loading() {
  return (
    <div className="skeleton-delayed" aria-busy="true" aria-label="Loading product">
      {/* Matches <PageHeader>: breadcrumb and title. */}
      <div className="border-b border-line bg-mist">
        <Container className="py-8 sm:py-12">
          <div className="h-5 w-56 max-w-full animate-pulse rounded bg-surface" />
          <div className="mt-3 h-9 w-96 max-w-full animate-pulse rounded-lg bg-surface sm:h-10" />
        </Container>
      </div>
      {/* Matches the product grid: photo (4:3) and details. */}
      <Container className="grid gap-8 py-8 sm:py-12 lg:grid-cols-2 lg:gap-14">
        <div>
          <div className="aspect-[4/3] animate-pulse rounded-lg bg-mist" />
          <div className="mt-3 grid grid-cols-5 gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-lg bg-mist" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-5 w-1/3 animate-pulse rounded bg-mist" />
          <div className="h-10 w-1/2 animate-pulse rounded-lg bg-mist" />
          <div className="h-24 animate-pulse rounded-xl bg-mist" />
          <div className="h-44 animate-pulse rounded-lg bg-mist" />
        </div>
      </Container>
    </div>
  );
}
