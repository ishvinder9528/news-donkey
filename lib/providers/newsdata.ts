import type { Category } from "@/types/news";
import { request } from "./request";
import { ProviderError, type NewsProvider } from "./types";

const CATEGORY_PARAM: Record<Category, string> = {
  general: "top,world",
  technology: "technology",
  business: "business",
  sports: "sports",
  entertainment: "entertainment",
  health: "health",
  science: "science",
  politics: "politics",
};

interface NewsDataResponse {
  status: string;
  results?: {
    title: string | null;
    meta_description: string | null;
    content: string | null;
    url: string | null;
    published_at: string | null;
    creator: string[] | null;
    media: { image_url: string | null } | null;
    source: { name: string | null; url: string | null } | null;
  }[];
}

/** On the free plan, paid fields hold a notice such as "ONLY AVAILABLE IN PAID PLANS". */
const withoutNotice = (value: string | null) =>
  value && /^ONLY AVAILABLE IN/i.test(value.trim()) ? null : value;

/** https://newsdata.io/documentation (API version 2). Free plan: 200 credits a day, 10 articles each. */
export function createNewsDataProvider(config: {
  apiKey: string;
  baseUrl: string | null;
  language: string;
  requestTimeoutMs: number;
}): NewsProvider {
  return {
    name: "newsdata",
    dailyLimit: 200,
    concurrency: 1,
    spacingMs: 500,
    async fetchCategory(category, signal) {
      const url = new URL(`${config.baseUrl ?? "https://newsdata.io/api/2"}/news`);
      url.search = new URLSearchParams({
        category: CATEGORY_PARAM[category],
        language: config.language,
        size: "10",
        remove_duplicate: "1",
      }).toString();
      const response = await request(`NewsData ${category}`, url, {
        headers: { "X-ACCESS-KEY": config.apiKey },
        timeoutMs: config.requestTimeoutMs,
        signal,
      });
      const body = (await response.json()) as NewsDataResponse;
      if (body.status !== "success" || !Array.isArray(body.results)) {
        throw new ProviderError(`NewsData ${category}: unexpected response`);
      }
      return body.results.map((item) => ({
        title: item.title,
        description: withoutNotice(item.meta_description),
        content: withoutNotice(item.content),
        image: item.media?.image_url,
        source: item.source?.name,
        sourceUrl: item.source?.url,
        author: item.creator?.join(", "),
        publishedAt: item.published_at,
        url: item.url,
      }));
    },
  };
}
