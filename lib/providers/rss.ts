import { XMLParser } from "fast-xml-parser";
import { FEEDS, type Feed } from "@/config/feeds";
import type { RawArticle } from "@/lib/normalize";
import { request } from "./request";
import { ProviderError, type NewsProvider } from "./types";

const ITEMS_PER_FEED = 15;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  textNodeName: "#text",
  parseTagValue: false,
  isArray: (name) => name === "item" || name === "media:content" || name === "media:thumbnail",
});

type Node = Record<string, unknown>;

function text(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return text(value[0]);
  if (value && typeof value === "object") return text((value as Node)["#text"]);
  return null;
}

/** The widest image the feed offers. */
function pickImage(item: Node): string | null {
  const nested = (item["media:group"] as Node | undefined)?.["media:content"];
  const media = [item["media:content"], item["media:thumbnail"], nested].flat().filter(Boolean) as Node[];
  const best = media
    .filter((m) => typeof m["@url"] === "string" && !/^(video|audio)/.test(String(m["@medium"] ?? m["@type"] ?? "")))
    .sort((a, b) => Number(b["@width"] ?? 0) - Number(a["@width"] ?? 0))[0];
  const enclosure = item.enclosure as Node | undefined;
  const url =
    (best?.["@url"] as string | undefined) ??
    (String(enclosure?.["@type"] ?? "").startsWith("image") ? (enclosure?.["@url"] as string) : undefined) ??
    text(item["content:encoded"])?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
  if (!url || /pixel|tracking/i.test(url)) return null;
  // BBC feeds list a 240px thumbnail; the same path serves larger sizes.
  return url.replace(/(ichef\.bbci\.co\.uk\/ace\/(?:standard|ws))\/240\//, "$1/976/");
}

export function parseFeed(xml: string, feed: Feed): RawArticle[] {
  const items = (parser.parse(xml) as { rss?: { channel?: { item?: Node[] } } }).rss?.channel?.item ?? [];
  return items.slice(0, ITEMS_PER_FEED).map((item) => ({
    title: text(item.title),
    description: text(item.description),
    content: text(item["content:encoded"]),
    image: pickImage(item),
    source: feed.source,
    sourceUrl: feed.home,
    author: text(item["dc:creator"]),
    publishedAt: text(item.pubDate),
    url: text(item.link),
  }));
}

/** Publisher RSS feeds: no key, no quota, no delay. One broken feed does not affect the others. */
export function createRssProvider(config: { requestTimeoutMs: number }): NewsProvider {
  return {
    name: "rss",
    dailyLimit: null,
    concurrency: 4,
    spacingMs: 0,
    async fetchCategory(category, signal) {
      const results = await Promise.allSettled(
        FEEDS[category].map(async (feed) => {
          const response = await request(`${feed.source} ${category}`, feed.url, {
            timeoutMs: config.requestTimeoutMs,
            signal,
          });
          return parseFeed(await response.text(), feed);
        }),
      );
      const articles = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
      for (const r of results) {
        if (r.status === "rejected") console.warn(`[news] feed failed: ${(r.reason as Error).message}`);
      }
      if (articles.length === 0) throw new ProviderError(`RSS ${category}: no feed returned any stories`);
      return articles;
    },
  };
}
