import { MessageSquareQuote } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

/**
 * Customer testimonials section. Until real reviews are collected and
 * published from the admin dashboard, it invites customers to leave one
 * rather than showing invented quotes.
 */
export function ReviewsInvite({ whatsappNumber }: { whatsappNumber: string }) {
  return (
    <section aria-labelledby="reviews-heading" className="pb-14 sm:pb-20">
      <Container>
        <div className="flex flex-col gap-6 rounded-2xl bg-brand-navy p-6 text-white sm:flex-row sm:items-center sm:p-10">
          <MessageSquareQuote className="size-10 shrink-0 text-white/60" aria-hidden="true" />
          <div className="flex-1">
            <h2 id="reviews-heading" className="font-wide text-xl font-extrabold sm:text-2xl">
              Bought from us? Tell others how it went.
            </h2>
            <p className="mt-2 max-w-2xl text-white/75">
              We publish genuine customer reviews here. Send yours on WhatsApp
              and let us know if we may show your first name with it.
            </p>
          </div>
          <a
            href={buildWhatsAppUrl(
              whatsappNumber,
              "Hello Coral Technologies, here is my review: ",
            )}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("ghost-light", "lg", "shrink-0")}
          >
            Send a review
          </a>
        </div>
      </Container>
    </section>
  );
}
