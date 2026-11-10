import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { SignOutButton } from "./sign-out-button";

const links = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/wishlist", label: "Wishlist" },
];

/** Frame for the signed-in account pages: title and section links. */
export function AccountShell({ title, active, name, children }: { title: string; active: string; name: string; children: ReactNode }) {
  return (
    <>
      <div className="border-b border-line bg-paper">
        <Container className="py-8 sm:py-10">
          <p className="text-sm text-ink-muted">Signed in as {name}</p>
          <h1 className="mt-1 font-wider text-3xl font-extrabold text-brand-navy-deep">{title}</h1>
        </Container>
      </div>
      <Container className="grid gap-8 py-8 sm:py-10 lg:grid-cols-[14rem_1fr] lg:gap-12">
        <nav aria-label="Your account">
          <ul className="rail -mx-4 auto-cols-max gap-2 px-4 lg:mx-0 lg:flex lg:flex-col lg:gap-1 lg:px-0">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active === l.href ? "page" : undefined}
                  className={`flex h-10 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap lg:rounded-lg ${
                    active === l.href ? "bg-brand-navy-deep text-white" : "text-brand-navy hover:bg-mist"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <SignOutButton />
            </li>
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </Container>
    </>
  );
}

export function AccountSkeleton() {
  return (
    <Container className="py-12" aria-busy="true" aria-label="Loading your account">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-mist" />
      <div className="mt-8 h-64 animate-pulse rounded-2xl bg-mist" />
    </Container>
  );
}
