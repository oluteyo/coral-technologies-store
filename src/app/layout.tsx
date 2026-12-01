import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteConfig } from "@/config/site";
import "./globals.css";

// Self-hosted Archivo (Latin subset) with both weight and width axes, so
// headings can be set wide like the logo. One file, no Google request.
const archivo = localFont({
  src: "./fonts/archivo-latin-wdth-normal.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  style: "normal",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteConfig.name} | Laptops from all major brands at Mithoo Business Centre`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    locale: "en_KE",
    siteName: siteConfig.name,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#06142f" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1e22" },
  ],
};

// Sets light/dark before the page paints, so there's no flash of the wrong
// theme. The storefront's default shopping experience is light, regardless
// of the visitor's device setting — dark is available, but only once someone
// has actually chosen it with the header's theme toggle (remembered after
// that). Admin pages are left alone — the dashboard keeps its current look
// either way.
const themeScript = `(function(){try{
  if (location.pathname.indexOf("/admin") === 0) return;
  var saved = localStorage.getItem("coral-theme");
  var theme = saved === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-KE" className={`${archivo.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
