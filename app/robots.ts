import type { MetadataRoute } from "next";

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// Certificate pages carry personal names, so they stay out of search, and so do the APIs.
// The organiser area isn't listed here, so robots.txt doesn't reveal its address; its pages
// already tell search engines not to index them.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/certificate/"] }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
