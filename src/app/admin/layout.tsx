import type { Metadata } from "next";
import { AdminThemeGuard } from "@/components/admin/theme-guard";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Coral Admin" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Everything under /admin: kept out of search engines, own look. */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-mist">
      <AdminThemeGuard />
      {children}
    </div>
  );
}
