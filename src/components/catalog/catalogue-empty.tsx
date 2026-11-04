import { PackageOpen, SearchX } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { buttonClasses } from "@/components/ui/button";

/**
 * Shown wherever products would appear but none do. It always gives the
 * customer a next step instead of an empty grid.
 *
 * - default: nothing is listed in this section yet
 * - query: a search found nothing
 * - noMatches: the chosen filters exclude everything
 */
export function CatalogueEmpty({
  whatsappNumber,
  subject,
  query,
  noMatches = false,
}: {
  whatsappNumber: string;
  /** What the customer was browsing, e.g. "HP laptops". */
  subject?: string;
  /** Search text, when the customer searched. */
  query?: string;
  noMatches?: boolean;
}) {
  const asking = query
    ? `Do you have "${query}" in stock?`
    : subject
      ? `What ${subject.toLowerCase()} do you have in stock?`
      : "What laptops do you have in stock?";

  const title = noMatches
    ? "No products match these filters"
    : query
      ? `No listed products match "${query}" yet`
      : "Our online catalogue is being added";

  const body = noMatches
    ? "Remove a filter to see more, or ask us on WhatsApp. We may have it at the shop."
    : "Stock changes daily at the shop. Ask us on WhatsApp for current models, specs and prices.";

  const Icon = noMatches || query ? SearchX : PackageOpen;

  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-line bg-surface p-6 sm:flex-row sm:items-center sm:gap-6 sm:p-8">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-brand-blue-soft text-brand-blue">
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <div className="flex-1">
        <h2 className="font-wide text-lg font-bold text-brand-navy">{title}</h2>
        <p className="mt-1 max-w-xl text-ink-muted">{body}</p>
      </div>
      <a
        href={buildWhatsAppUrl(whatsappNumber, `Hello Coral Technologies. ${asking}`)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses("whatsapp", "md", "shrink-0")}
      >
        <WhatsAppIcon className="size-4" />
        Ask what&apos;s in stock
      </a>
    </div>
  );
}
