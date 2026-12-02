import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/config/site";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteConfig.name} | Laptops from all major brands at Mithoo Business Centre`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: { type: "website", locale: "en_KE", siteName: siteConfig.name },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfa" },
    { media: "(prefers-color-scheme: dark)", color: "#1d2a2e" },
  ],
};

const themeScript = `(function(){try{
  if (location.pathname.indexOf("/admin") === 0) return;
  var saved = localStorage.getItem("coral-theme");
  document.documentElement.setAttribute("data-theme", saved === "dark" ? "dark" : "light");
}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-KE" className="h-full antialiased">
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
