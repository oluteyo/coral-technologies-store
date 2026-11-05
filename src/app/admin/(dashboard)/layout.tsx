import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { AdminMenuToggle } from "@/components/admin/admin-menu-toggle";
import { AdminNavLinks } from "@/components/admin/admin-nav";
import { NAV_ITEMS } from "@/components/admin/nav-items";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { can, roleLabels } from "@/lib/auth/permissions";
import { requireAdmin } from "@/server/admin/auth";

/**
 * Admin shell: navy sidebar on desktop, a collapsible menu on phones.
 * The parts that depend on who is signed in stream in behind Suspense.
 */
export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="flex flex-col bg-brand-navy text-white lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0">
        <AdminMenuToggle brand={<Brand />}>
          <nav aria-label="Admin" className="flex flex-1 flex-col gap-6 px-3 pb-4 lg:overflow-y-auto">
            <Suspense fallback={<div className="h-64" />}>
              <SidebarContent />
            </Suspense>
          </nav>
        </AdminMenuToggle>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5">
      <Image src="/brand/coral-logo-512.webp" alt="" width={36} height={36} className="rounded-full bg-white" />
      <span className="leading-none">
        <span className="block font-wider font-extrabold">CORAL</span>
        <span className="block text-[0.65rem] font-semibold tracking-wider text-white/70">SHOP ADMIN</span>
      </span>
    </Link>
  );
}

async function SidebarContent() {
  const user = await requireAdmin();
  const items = NAV_ITEMS.filter((i) => can(user.role, i.permission));
  return (
    <>
      <AdminNavLinks items={items} />
      <div className="mt-auto space-y-1 border-t border-white/15 pt-4">
        <div className="px-3 pb-2">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="text-xs text-white/60">{roleLabels[user.role].label}</p>
        </div>
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          View shop
        </Link>
        <SignOutButton />
      </div>
    </>
  );
}
