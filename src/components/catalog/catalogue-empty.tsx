import { PackageOpen, SearchX } from "lucide-react";
import { brandItem, withArticle } from "@/config/catalog";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { buttonClasses } from "@/components/ui/button";

/** "Sound bars" → "sound bars", but "TVs" and "HP laptops" keep their capitals. */
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/**
 * Shown wherever products would appear but none do. It always gives the
 * customer a next step instead of an empty grid.
 *
 * - default: nothing is listed in this section yet
 * - query: a search found nothing
 * - noMatches: the chosen filters exclude everything
 * - brand: a brand page with nothing listed; invites a request instead
 */
export function CatalogueEmpty({
  whatsappNumber,
  subject,
  query,
  noMatches = false,
  brand,
  noun = "laptop",
}: {
  whatsappNumber: string;
  /** What the customer was browsing, e.g. "HP laptops". */
  subject?: string;
  /** Search text, when the customer searched. */
  query?: string;
  noMatches?: boolean;
  /** Brand name, on a brand page with no products listed. */
  brand?: string;
  /** What this section sells, in the singular: "laptop" or "phone". */
  noun?: string;
}) {
  const brandRequest = Boolean(brand) && !noMatches && !query;
  const item = brand ? brandItem(brand, noun) : ""; // "Samsung phone", "Apple iPhone"
  const anItem = item ? withArticle(item) : "";
  const asking = brandRequest
    ? `Can you get me ${anItem}? This is the model / specs I'm looking for:`
    : query
    ? `Do you have "${query}" in stock?`
    : subject
      ? `What ${lowerFirst(subject)} do you have in stock?`
      : `What ${noun}s do you have in stock?`;

  const title = brandRequest
    ? `No ${item}s listed right now`
    : noMatches
    ? "No products match these filters"
    : query
      ? `No listed products match "${query}" yet`
      : "Our online catalogue is being added";

  const body = brandRequest
    ? `Tell us the ${brand} model or specs you want on WhatsApp and we'll let you know what we can get and the price.`
    : noMatches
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
        {brandRequest ? `Ask for ${anItem}` : <>Ask what&apos;s in stock</>}
      </a>
    </div>
  );
}
