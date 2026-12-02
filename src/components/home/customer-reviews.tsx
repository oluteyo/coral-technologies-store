import { Quote, Star } from "lucide-react";
import { Container } from "@/components/ui/container";

/**
 * Layout-ready review section. Replace the clearly marked preview entries with
 * approved, verifiable customer reviews before a production release.
 */
const previewReviews = [
  { name: "Client review", detail: "Verified-purchase review placeholder", quote: "Add an approved client review here to show the buying experience, product condition and delivery." },
  { name: "Client review", detail: "Verified-purchase review placeholder", quote: "Add an approved client review here to build trust around warranty support and customer care." },
  { name: "Client review", detail: "Verified-purchase review placeholder", quote: "Add an approved client review here to highlight the real value customers found at Coral." },
] as const;

export function CustomerReviews() {
  return (
    <section aria-labelledby="reviews-heading" className="pt-12 sm:pt-16">
      <Container>
        <div className="glass-panel overflow-hidden rounded-[1.5rem] p-6 sm:p-8 lg:p-10">
          <div className="max-w-2xl">
            <p className="text-sm font-bold tracking-[0.12em] text-brand-red uppercase">Customer experience</p>
            <h2 id="reviews-heading" className="mt-2 font-wider text-2xl font-extrabold text-ink sm:text-3xl">
              A review section built for real client stories.
            </h2>
            <p className="mt-3 text-ink-muted">
              These cards are visual placeholders for the preview. Only publish verified, permissioned customer feedback when the site goes live.
            </p>
          </div>

          <ul className="mt-7 grid gap-4 lg:grid-cols-3">
            {previewReviews.map((review, index) => (
              <li key={index} className="rounded-2xl border border-line bg-surface/80 p-5 shadow-card backdrop-blur">
                <Quote className="size-6 text-brand-red" aria-hidden="true" />
                <p className="mt-4 leading-relaxed text-ink">{review.quote}</p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                  <div>
                    <p className="font-bold text-ink">{review.name}</p>
                    <p className="text-xs text-ink-subtle">{review.detail}</p>
                  </div>
                  <span className="flex gap-0.5 text-brand-red" aria-label="Five-star review layout placeholder">
                    {Array.from({ length: 5 }, (_, star) => <Star key={star} className="size-3.5 fill-current" aria-hidden="true" />)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
