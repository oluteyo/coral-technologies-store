import { MessageSquareQuote } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

/**
 * Customer reviews. No reviews have been collected and verified yet, so this
 * shows an honest empty state instead of invented names, ratings or quotes.
 */
export function ReviewsInvite({ whatsappNumber }: { whatsappNumber: string }) {
  return (
    <section aria-labelledby="reviews-heading" className="py-14 sm:py-20">
      <Container>
        <SectionHeading id="reviews-heading" title="What customers say" />
        <div className="mt-8 flex flex-col items-start gap-6 rounded-2xl border border-dashed border-line p-6 sm:flex-row sm:items-center sm:p-10">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-mist text-brand-navy">
            <MessageSquareQuote className="size-7" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <p className="font-wide text-lg font-bold text-brand-navy-deep">No reviews published yet</p>
            <p className="mt-1.5 max-w-2xl text-ink-muted">
              We only show genuine reviews from customers who bought from us. Bought something? Send us your review on WhatsApp
              and tell us whether we may show your first name with it.
            </p>
          </div>
          <a
            href={buildWhatsAppUrl(whatsappNumber, "Hello Coral Technologies, here is my review: ")}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("secondary", "lg", "shrink-0")}
          >
            Send a review
          </a>
        </div>
      </Container>
    </section>
  );
}
