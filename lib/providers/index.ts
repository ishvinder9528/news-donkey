import "server-only";
import type { NewsConfig } from "@/config/news";
import { createGNewsProvider } from "./gnews";
import { createNewsDataProvider } from "./newsdata";
import { createRssProvider } from "./rss";
import type { NewsProvider } from "./types";

export function createProvider(config: NewsConfig): NewsProvider {
  if (config.provider === "newsdata") return createNewsDataProvider(config);
  if (config.provider === "gnews") return createGNewsProvider(config);
  return createRssProvider(config);
}
