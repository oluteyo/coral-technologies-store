import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Generates /robots.txt. Without this file the request fell through to the
 * catch-all [department] route and came back as a 404 page (confirmed live
 * via Lighthouse — this was the one thing keeping the SEO score below 100).
 *
 * Admin, API, auth and the customer's own private pages (cart, checkout,
 * account, a specific order) are kept out of the index; everything a
 * shopper would actually want to find (home, departments, products, brand
 * pages, search) stays crawlable.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/account", "/cart", "/checkout", "/order", "/order/"],
    },
    host: siteUrl,
  };
}
