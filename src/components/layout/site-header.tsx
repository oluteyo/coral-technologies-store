import Link from "next/link";
import { User } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getDepartmentMedia, getDepartmentSummaries } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { CartLink } from "@/components/cart/cart-link";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { WishlistLink } from "@/components/wishlist/wishlist-link";
import { HeaderIconLabel, headerIconClass } from "./header-icon";
import { Logo } from "./logo";
import { buildMenu } from "./menu-data";
import { MobileMenu } from "./mobile-menu";
import { SearchForm } from "./search-form";
import { ThemeToggle } from "./theme-toggle";

/** Glassy, compact global header: one calm navigation pattern on every shop page. */
export async function SiteHeader() {
  const [settings, summaries, media] = await Promise.all([getStoreSettings(), getDepartmentSummaries(), getDepartmentMedia()]);
  const menu = buildMenu(summaries, media);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, "Hello Coral Technologies, I have a question.");

  return (
    <header className="z-40 border-b border-line/80 bg-surface/80 shadow-[0_1px_0_rgb(255_255_255/0.28)] backdrop-blur-xl md:sticky md:top-0">
      {settings.announcement ? (
        <div className="border-b border-line/70 bg-paper/75">
          <Container className="flex min-h-8 items-center justify-center py-1 text-center text-xs font-medium text-ink-muted">{settings.announcement}</Container>
        </div>
      ) : null}
      <Container className="flex h-15 items-center gap-3 sm:h-[4.25rem] lg:gap-5">
        <MobileMenu phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} whatsappUrl={whatsappUrl} departments={menu} />
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-4 text-sm font-semibold text-ink-muted lg:flex">
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          <Link href="/shop" className="hover:text-ink">Deals</Link>
          <Link href="/repairs" className="hover:text-ink">Repairs</Link>
          <Link href="/about" className="hover:text-ink">About</Link>
        </nav>
        <SearchForm id="header-search" className="hidden min-w-0 flex-1 md:block lg:max-w-xl" />
        <div className="ml-auto flex items-center sm:gap-1">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className={`${headerIconClass} text-whatsapp md:hidden`}><WhatsAppIcon className="size-[1.25rem]" /></a>
          <ThemeToggle className="max-sm:hidden" />
          <Link href="/account" aria-label="Your account" className={`${headerIconClass} max-sm:hidden`}>
            <HeaderIconLabel icon={<User className="size-[1.25rem]" aria-hidden="true" />} label="Account" />
          </Link>
          <WishlistLink />
          <CartLink />
        </div>
      </Container>
      <Container className="pb-3 md:hidden"><SearchForm id="mobile-search" /></Container>
    </header>
  );
}
