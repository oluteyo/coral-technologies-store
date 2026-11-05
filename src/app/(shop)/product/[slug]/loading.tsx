import { Container } from "@/components/ui/container";

/** Shown instantly while a product page loads. */
export default function Loading() {
  return (
    <Container className="grid gap-8 py-12 lg:grid-cols-2 lg:gap-14" aria-busy="true" aria-label="Loading product">
      <div className="aspect-[4/3] animate-pulse rounded-2xl bg-mist" />
      <div className="space-y-4">
        <div className="h-8 w-3/4 animate-pulse rounded-lg bg-mist" />
        <div className="h-10 w-1/3 animate-pulse rounded-lg bg-mist" />
        <div className="h-28 animate-pulse rounded-xl bg-mist" />
        <div className="h-32 animate-pulse rounded-2xl bg-mist" />
      </div>
    </Container>
  );
}
