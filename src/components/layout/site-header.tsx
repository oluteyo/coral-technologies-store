import Link from "next/link";
import { MapPin, Phone, User } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getDepartmentSummaries } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { CartLink } from "@/components/cart/cart-link";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { WishlistLink } from "@/components/wishlist/wishlist-link";
import { Logo } from "./logo";
import { MegaMenu } from "./mega-menu";
import { buildMenu } from "./menu-data";
import { MobileMenu } from "./mobile-menu";
import { SearchForm } from "./search-form";

/**
 * The same header on every shop page: announcement bar, logo, search,
 * account, wishlist and cart, then the eight departments with their menus.
 */
export async function SiteHeader() {
  const [settings, summaries] = await Promise.all([getStoreSettings(), getDepartmentSummaries()]);
  const menu = buildMenu(summaries);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, "Hello Coral Technologies, I have a question.");

  return (
    <header className="z-40 bg-surface md:sticky md:top-0 shadow-[0_1px_0_var(--color-line)]">
      {/* Announcement bar: the admin's message (Admin → Website), plus pickup and support details. */}
      <div className="bg-brand-navy-deep text-white">
        <Container className="flex h-9 items-center justify-between gap-6 text-xs sm:text-[0.8rem]">
          <p className="min-w-0 truncate font-medium">
            {settings.announcement || "Order on WhatsApp and collect from our shop, or ask about delivery"}
          </p>
          <div className="hidden shrink-0 items-center gap-5 text-white/85 md:flex">
            <Link href="/delivery" className="flex items-center gap-1.5 hover:text-white hover:underline">
              <MapPin className="size-3.5" aria-hidden="true" />
              Pickup: {settings.addressLine}
            </Link>
            <a href={`tel:${settings.phoneE164}`} className="flex items-center gap-1.5 hover:text-white hover:underline">
              <Phone className="size-3.5" aria-hidden="true" />
              {settings.phoneDisplay}
            </a>
          </div>
        </Container>
      </div>

      <Container className="flex h-16 items-center gap-2 sm:h-[4.5rem] lg:gap-8">
        <MobileMenu
          phoneDisplay={settings.phoneDisplay}
          phoneE164={settings.phoneE164}
          whatsappUrl={whatsappUrl}
          departments={menu}
        />
        <Logo />
        <SearchForm id="header-search" className="hidden flex-1 md:block lg:max-w-2xl" />
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-whatsapp hover:bg-mist xl:flex"
          >
            <WhatsAppIcon className="size-5" />
            WhatsApp us
          </a>
          <Link
            href="/account"
            aria-label="Your account"
            className="flex size-11 items-center justify-center rounded-full text-brand-navy hover:bg-mist"
          >
            <User className="size-[1.4rem]" aria-hidden="true" />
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
