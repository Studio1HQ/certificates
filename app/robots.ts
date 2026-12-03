import type { MetadataRoute } from "next";
import { getOrigin } from "@/lib/site";

// Certificate pages carry personal names, so they stay out of search, and so do the APIs.
// The organiser area isn't listed here, so robots.txt doesn't reveal its address; its pages
// already tell search engines not to index them.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || (await getOrigin())).replace(/\/+$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/certificate/"] }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
