import type { MetadataRoute } from "next";
import { getOrigin } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || (await getOrigin())).replace(/\/+$/, "");
  return [{ url: `${site}/`, changeFrequency: "weekly", priority: 1 }];
}
