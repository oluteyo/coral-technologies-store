import Link from "next/link";
import { Phone, User } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getDepartmentMedia, getDepartmentSummaries } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { CartLink } from "@/components/cart/cart-link";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { WishlistLink } from "@/components/wishlist/wishlist-link";
import { headerIconClass } from "./header-icon";
import { Logo } from "./logo";
import { MegaMenu } from "./mega-menu";
import { buildMenu } from "./menu-data";
import { MobileMenu } from "./mobile-menu";
import { SearchForm } from "./search-form";

/**
 * The same header on every shop page, matching the approved mockup:
 * 1. an optional announcement (Admin → Website), only when one is set;
 * 2. a clean white row: logo, flat Home/Shop/About/Contact links, a wide
 *    centred search field, call/WhatsApp contact text, account and cart;
 * 3. the eight departments as an icon row below (MegaMenu, restyled).
 */
export async function SiteHeader() {
  const [settings, summaries, media] = await Promise.all([getStoreSettings(), getDepartmentSummaries(), getDepartmentMedia()]);
  const menu = buildMenu(summaries, media);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, "Hello Coral Technologies, I have a question.");
  const navLink = "font-medium text-ink-muted hover:text-brand-navy";

  return (
    <header className="z-40 bg-surface md:sticky md:top-0 shadow-[0_1px_0_var(--color-line)]">
      {settings.announcement ? (
        <div className="bg-ink-fixed text-white">
          <Container className="flex min-h-9 items-center justify-center py-1.5 text-center text-xs font-medium sm:text-sm">
            {settings.announcement}
          </Container>
        </div>
      ) : null}

      <Container className="flex h-16 items-center gap-3 sm:h-[4.5rem] lg:gap-6">
        <MobileMenu phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} whatsappUrl={whatsappUrl} departments={menu} />
        <Logo />

        {/* Flat primary nav, matching the mockup: Home / Shop / About Us / Contact. */}
        <nav aria-label="Primary" className="hidden items-center gap-5 text-sm lg:flex">
          <Link href="/" className="font-semibold text-brand-red">Home</Link>
          <Link href="/shop" className={navLink}>Shop</Link>
          <Link href="/about" className={navLink}>About Us</Link>
          <Link href="/contact" className={navLink}>Contact</Link>
        </nav>

        <SearchForm id="header-search" className="hidden flex-1 md:block" />

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <a href={`tel:${settings.phoneE164}`} className="hidden items-center gap-1.5 text-sm text-ink-muted hover:text-brand-navy xl:flex">
            <Phone className="size-4 text-brand-navy" aria-hidden="true" />
            <span>Call Us: <span className="font-semibold text-ink">{settings.phoneDisplay}</span></span>
          </a>
          <span className="hidden h-5 w-px bg-line xl:block" aria-hidden="true" />
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 text-sm text-ink-muted hover:text-whatsapp xl:flex"
          >
            <WhatsAppIcon className="size-4 text-whatsapp" />
            <span>WhatsApp: <span className="font-semibold text-ink">{settings.phoneDisplay}</span></span>
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className={`${headerIconClass} text-whatsapp md:hidden`}
          >
            <WhatsAppIcon className="size-[1.35rem]" />
          </a>
          <Link href="/account" aria-label="Your account" className={`${headerIconClass} max-sm:hidden`}>
            <User className="size-[1.35rem]" aria-hidden="true" />
          </Link>
          <WishlistLink className="max-sm:hidden" />
          <CartLink />
        </div>
      </Container>

      <Container className="pb-3 md:hidden">
        <SearchForm id="mobile-search" />
      </Container>

      {/* Contact row on phones (the mockup shows Call/WhatsApp directly under the search field). */}
      <Container className="flex items-center gap-4 pb-3 text-xs text-ink-muted sm:hidden">
        <a href={`tel:${settings.phoneE164}`} className="flex items-center gap-1.5">
          <Phone className="size-3.5 text-brand-navy" aria-hidden="true" />
          Call Us: <span className="font-semibold text-ink">{settings.phoneDisplay}</span>
        </a>
        <span className="h-4 w-px bg-line" aria-hidden="true" />
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5">
          <WhatsAppIcon className="size-3.5 text-whatsapp" />
          WhatsApp: <span className="font-semibold text-ink">{settings.phoneDisplay}</span>
        </a>
      </Container>

      <MegaMenu departments={menu} />
    </header>
  );
}
