import { ViewTransition } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

/** Shop pages share the header (search, cart, categories) and footer; the content in between cross-fades. */
export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-brand-blue focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex flex-1 flex-col">
        {/*
          Page changes cross-fade this area (see "Smooth page changes" in
          globals.css). Header and footer sit outside it, so they never move.
        */}
        <ViewTransition update="page-fade" enter="page-fade" exit="page-fade" default="none">
          <div className="flex flex-1 flex-col">{children}</div>
        </ViewTransition>
      </main>
      <SiteFooter />
    </>
  );
}
