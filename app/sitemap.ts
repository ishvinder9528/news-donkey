import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { articlePath } from "@/lib/format";
import { getNews } from "@/services/news";
import { CATEGORIES } from "@/types/news";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { articles, lastUpdated, isSample } = await getNews();
  const lastModified = lastUpdated ?? undefined;
  return [
    { url: site.url, lastModified, changeFrequency: "hourly", priority: 1 },
    { url: `${site.url}/latest`, lastModified, changeFrequency: "hourly", priority: 0.8 },
    ...CATEGORIES.map((c) => ({ url: `${site.url}/category/${c}`, lastModified, changeFrequency: "hourly" as const, priority: 0.8 })),
    ...(isSample ? [] : articles).map((a) => ({ url: `${site.url}${articlePath(a)}`, lastModified: a.publishedAt, priority: 0.5 })),
  ];
}
