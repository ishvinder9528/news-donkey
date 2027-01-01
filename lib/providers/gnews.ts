import type { Category } from "@/types/news";
import { request } from "./request";
import { ProviderError, type NewsProvider } from "./types";

interface GNewsResponse {
  articles?: {
    title: string;
    description: string | null;
    content: string | null;
    url: string;
    image: string | null;
    publishedAt: string;
    source: { name: string; url: string };
  }[];
}

/** https://gnews.io/docs. Free plan: 100 requests a day, one per second, non-commercial use only. */
export function createGNewsProvider(config: {
  apiKey: string;
  baseUrl: string | null;
  language: string;
  requestTimeoutMs: number;
}): NewsProvider {
  const base = config.baseUrl ?? "https://gnews.io/api/v4";

  function endpoint(category: Category): URL {
    const common = { lang: config.language, max: "10" };
    // GNews has no politics category, so that section uses search.
    if (category === "politics") {
      const url = new URL(`${base}/search`);
      url.search = new URLSearchParams({
        ...common,
        q: "politics OR election OR parliament OR congress",
        in: "title,description",
      }).toString();
      return url;
    }
    const url = new URL(`${base}/top-headlines`);
    url.search = new URLSearchParams({ ...common, category }).toString();
    return url;
  }

  return {
    name: "gnews",
    dailyLimit: 100,
    concurrency: 1,
    spacingMs: 1_200,
    async fetchCategory(category, signal) {
      const response = await request(`GNews ${category}`, endpoint(category), {
        headers: { "X-Api-Key": config.apiKey },
        timeoutMs: config.requestTimeoutMs,
        signal,
      });
      const body = (await response.json()) as GNewsResponse;
      if (!Array.isArray(body.articles)) throw new ProviderError(`GNews ${category}: unexpected response`);
      return body.articles.map((item) => ({
        ...item,
        content: item.content?.replace(/\s*\[\d+ chars\]\s*$/, ""),
        source: item.source?.name,
        sourceUrl: item.source?.url,
      }));
    },
  };
}
