import { MapPin, Phone } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getActiveCategories, getBrands } from "@/server/catalog";
import { getStoreSettings } from "@/server/store-settings";
import { CartLink } from "@/components/cart/cart-link";
import { Container } from "@/components/ui/container";
import { CategoryNav } from "./category-nav";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { shopNav } from "./nav-links";
import { SearchForm } from "./search-form";

export async function SiteHeader() {
  const [settings, categories, brands] = await Promise.all([getStoreSettings(), getActiveCategories(), getBrands()]);
  const shopLinks = shopNav(categories, brands);
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Hello Coral Technologies, I have a question.",
  );

  return (
    <header className="z-40 bg-surface md:sticky md:top-0 shadow-[0_1px_0_var(--color-line)]">
      {/* Announcement bar: admin-editable text, otherwise the shop address. */}
      <div className="bg-brand-navy-deep text-white">
        <Container className="flex h-9 items-center justify-between gap-4 text-xs sm:text-sm">
          <p className="flex min-w-0 items-center gap-1.5 truncate">
            {settings.announcement ? (
              settings.announcement
            ) : (
              <>
                <MapPin className="size-3.5 shrink-0 text-white/70" aria-hidden="true" />
                <span className="truncate">Visit us: {settings.addressLine}</span>
              </>
            )}
          </p>
          <a
            href={`tel:${settings.phoneE164}`}
            className="hidden shrink-0 items-center gap-1.5 font-medium hover:underline sm:flex"
          >
            <Phone className="size-3.5 text-white/70" aria-hidden="true" />
            {settings.phoneDisplay}
          </a>
        </Container>
      </div>

      <Container className="flex h-16 items-center gap-3 sm:h-[4.5rem] lg:gap-8">
        <Logo />
        <SearchForm id="header-search" className="hidden flex-1 md:block lg:max-w-xl" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-11 items-center rounded-lg px-3 text-sm font-semibold text-whatsapp hover:bg-mist lg:flex"
          >
            Chat on WhatsApp
          </a>
          <CartLink />
          <MobileMenu
            phoneDisplay={settings.phoneDisplay}
            phoneE164={settings.phoneE164}
            whatsappUrl={whatsappUrl}
            shopLinks={shopLinks}
          />
        </div>
      </Container>

      <Container className="pb-3 md:hidden">
        <SearchForm id="mobile-search" />
      </Container>

      <CategoryNav shopLinks={shopLinks} />
    </header>
  );
}
