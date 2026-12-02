import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  cacheComponents: true,
  // Old addresses (before the eight departments) forward to their new pages,
  // so bookmarks and search results keep working.
  async redirects() {
    const moved: [string, string][] = [
      ["/category/business-laptops", "/laptops/business"],
      ["/category/gaming-laptops", "/laptops/gaming"],
      ["/category/desktops", "/desktops"],
      ["/category/all-in-one", "/all-in-one"],
      ["/category/phones", "/smartphones"],
      ["/category/monitors", "/monitors"],
      ["/category/accessories", "/accessories"],
      ["/category/phone-accessories", "/accessories"],
      ["/category/tvs", "/tvs"],
      ["/category/sound-bars", "/sound-bars"],
      ["/category/:slug", "/shop"],
      ["/phones", "/smartphones"],
      ["/phones/:brand", "/smartphones?brand=:brand"],
    ];
    return moved.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
