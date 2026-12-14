import Link from "next/link";
import { HelpCircle, Mail, Phone, PackageSearch, User } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getDepartmentMedia, getDepartmentSummaries } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { CartLink } from "@/components/cart/cart-link";
import { Container } from "@/components/ui/container";
import { WishlistLink } from "@/components/wishlist/wishlist-link";
import { Logo } from "./logo";
import { MegaMenu } from "./mega-menu";
import { buildMenu } from "./menu-data";
import { MobileMenu } from "./mobile-menu";
import { SearchForm } from "./search-form";

/**
 * The same header on every shop page, matching the approved Intech-style
 * reference:
 * 1. a slim burgundy information strip (phone/email left, order tracking
 *    and help on the right) — desktop only, the mobile spec has no room
 *    for it;
 * 2. the burgundy-to-orange main header: logo, a wide white search field,
 *    wishlist/account/cart;
 * 3. a plain white row of the eight departments below (MegaMenu).
 * The burgundy/orange/white here are the shop's fixed brand colours, not
 * theme tokens, so this chrome looks the same in light and dark mode.
 */
export async function SiteHeader() {
  const [settings, summaries, media] = await Promise.all([getStoreSettings(), getDepartmentSummaries(), getDepartmentMedia()]);
  const menu = buildMenu(summaries, media);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, "Hello Coral Technologies, I have a question.");

  return (
    <header className="z-40 md:sticky md:top-0">
      {settings.announcement ? (
        <div className="bg-ink-fixed text-white">
          <Container className="flex min-h-9 items-center justify-center py-1.5 text-center text-xs font-medium sm:text-sm">
            {settings.announcement}
          </Container>
        </div>
      ) : null}

      {/* 1. Burgundy information strip. */}
      <div className="hidden bg-[#3a1118] text-white/90 md:block">
        <Container className="flex h-9 items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4">
            <a href={`tel:${settings.phoneE164}`} className="flex items-center gap-1.5 hover:text-white">
              <Phone className="size-3.5" aria-hidden="true" />
              {settings.phoneDisplay}
            </a>
            {settings.email ? (
              <a href={`mailto:${settings.email}`} className="hidden items-center gap-1.5 hover:text-white lg:flex">
                <Mail className="size-3.5" aria-hidden="true" />
                {settings.email}
              </a>
            ) : null}
          </div>
          <div className="flex items-center gap-4 font-medium">
            <Link href="/account/orders" className="flex items-center gap-1.5 hover:text-white">
              <PackageSearch className="size-3.5" aria-hidden="true" />
              Track Order
            </Link>
            <Link href="/contact" className="flex items-center gap-1.5 hover:text-white">
              <HelpCircle className="size-3.5" aria-hidden="true" />
              Help
            </Link>
          </div>
        </Container>
      </div>

      {/* 2. Main header: burgundy-to-orange gradient, always — the shop's own colour, not a theme. */}
      <div className="bg-[linear-gradient(100deg,#3a1118_0%,#bd0908_45%,#f26a1f_100%)] shadow-[0_2px_10px_rgb(0_0_0/0.18)]">
        <Container className="flex h-16 items-center gap-3 sm:h-[4.5rem] lg:gap-6">
          <MobileMenu phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} whatsappUrl={whatsappUrl} departments={menu} light />
          <Logo tone="light" />

          <SearchForm id="header-search" tone="light" className="hidden flex-1 md:block" />

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <WishlistLink light className="max-sm:hidden" />
            <Link href="/account" aria-label="Your account" className="relative flex h-12 min-w-11 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 text-white hover:bg-white/15 max-sm:hidden sm:px-2">
              <User className="size-[1.35rem]" aria-hidden="true" />
              <span className="hidden text-[0.7rem] leading-none font-medium xl:block">Account</span>
            </Link>
            <CartLink light />
          </div>
        </Container>

        <Container className="pb-3 md:hidden">
          <SearchForm id="mobile-search" tone="light" />
        </Container>
      </div>

      {/* Contact row on phones, under the gradient header (no room there for the burgundy strip). */}
      <div className="bg-surface sm:hidden">
        <Container className="flex items-center gap-4 py-2.5 text-xs text-ink-muted">
          <a href={`tel:${settings.phoneE164}`} className="flex items-center gap-1.5">
            <Phone className="size-3.5 text-ink-subtle" aria-hidden="true" />
            Call Us: <span className="font-semibold text-ink">{settings.phoneDisplay}</span>
          </a>
          <span className="h-4 w-px bg-line" aria-hidden="true" />
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5">
            WhatsApp: <span className="font-semibold text-ink">{settings.phoneDisplay}</span>
          </a>
        </Container>
      </div>

      {/* 3. Plain white department row. */}
      <MegaMenu departments={menu} />
    </header>
  );
}
