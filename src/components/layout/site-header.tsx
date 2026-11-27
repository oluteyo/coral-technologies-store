import Link from "next/link";
import { MapPin, User } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getDepartmentMedia, getDepartmentSummaries } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { CartLink } from "@/components/cart/cart-link";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { WishlistLink } from "@/components/wishlist/wishlist-link";
import { HeaderIconLabel, headerIconClass } from "./header-icon";
import { Logo } from "./logo";
import { MegaMenu } from "./mega-menu";
import { buildMenu } from "./menu-data";
import { MobileMenu } from "./mobile-menu";
import { SearchForm } from "./search-form";
import { ThemeToggle } from "./theme-toggle";

/**
 * The same header on every shop page:
 * 1. an optional announcement (Admin → Website), only when one is set;
 * 2. a slim service bar (help pages, pickup address, WhatsApp);
 * 3. logo, a large search field, account, wishlist and cart;
 * 4. the eight departments with their menus.
 */
export async function SiteHeader() {
  const [settings, summaries, media] = await Promise.all([getStoreSettings(), getDepartmentSummaries(), getDepartmentMedia()]);
  const menu = buildMenu(summaries, media);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, "Hello Coral Technologies, I have a question.");

  return (
    <header className="z-40 bg-surface md:sticky md:top-0 shadow-[0_1px_0_var(--color-line)]">
      {settings.announcement ? (
        <div className="bg-ink-fixed text-white">
          <Container className="flex min-h-9 items-center justify-center py-1.5 text-center text-xs font-medium sm:text-sm">
            {settings.announcement}
          </Container>
        </div>
      ) : null}

      <div className="hidden border-b border-line md:block">
        <Container className="flex h-9 items-center justify-between gap-6 text-xs text-ink-muted">
          <nav aria-label="Help" className="flex items-center gap-5">
            <Link href="/repairs" className="hover:text-ink">Repairs</Link>
            <Link href="/warranty" className="hover:text-ink">Warranty</Link>
            <Link href="/delivery" className="hover:text-ink">Delivery and pickup</Link>
            <Link href="/order-enquiries" className="hover:text-ink">Order help</Link>
          </nav>
          <div className="flex items-center gap-5">
            <Link href="/contact#visit" className="flex items-center gap-1.5 hover:text-ink">
              <MapPin className="size-3.5" aria-hidden="true" />
              {settings.addressLine}
            </Link>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 font-semibold text-whatsapp hover:underline">
              <WhatsAppIcon className="size-3.5" />
              WhatsApp {settings.phoneDisplay}
            </a>
          </div>
        </Container>
      </div>

      <Container className="flex h-16 items-center gap-2 sm:h-[4.5rem] lg:gap-8">
        <MobileMenu phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} whatsappUrl={whatsappUrl} departments={menu} />
        <Logo />
        <SearchForm id="header-search" className="hidden flex-1 md:block lg:max-w-3xl" />
        <div className="ml-auto flex items-center sm:gap-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className={`${headerIconClass} text-whatsapp md:hidden`}
          >
            <WhatsAppIcon className="size-[1.35rem]" />
          </a>
          <ThemeToggle className="max-sm:hidden" />
          {/* On phones the account link and theme switch are in the menu, to leave room for the logo. */}
          <Link href="/account" aria-label="Your account" className={`${headerIconClass} max-sm:hidden`}>
            <HeaderIconLabel icon={<User className="size-[1.35rem]" aria-hidden="true" />} label="Account" />
          </Link>
          <WishlistLink />
          <CartLink />
        </div>
      </Container>

      <Container className="pb-3 md:hidden">
        <SearchForm id="mobile-search" />
      </Container>

      <MegaMenu departments={menu} />
    </header>
  );
}
