import type { MetadataRoute } from "next";

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// Certificate pages carry personal names, so they stay out of search; the organiser area and APIs too.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/organiser", "/api/", "/certificate/"] }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
