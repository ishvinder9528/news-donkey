import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { imageCandidates } from "@/config/image-hosts";
import { articleIdFromSlug, articlePath } from "@/lib/format";
import { canonicalUrl, mergeArticles, normalizeArticle, toPlainText } from "@/lib/normalize";
import { createNewsDataProvider } from "@/lib/providers/newsdata";
import { createGNewsProvider } from "@/lib/providers/gnews";
import { parseFeed } from "@/lib/providers/rss";
import { createFileStore } from "@/lib/store/file-store";
import { buildHome, queryArticles, searchArticles, trendingTopics } from "@/services/queries";
import type { Article, Category } from "@/types/news";

const now = new Date("2027-01-01T12:00:00Z");
const make = (title: string, url: string, category: Category = "general", extra = {}): Article =>
  normalizeArticle({ title, url, source: "Example", publishedAt: "2027-01-01T10:00:00Z", ...extra }, category, now)!;
const options = { now, retentionMs: 7 * 86_400_000, maxPerCategory: 60 };

afterEach(() => vi.unstubAllGlobals());

describe("normalising", () => {
  it("reduces address variants to one canonical URL", () => {
    const expected = "https://example.com/a?id=7";
    for (const url of ["http://www.example.com/a/?utm_source=x&id=7#top", "https://example.com/a?id=7&at_medium=RSS", "https://EXAMPLE.com/a?id=7"]) {
      expect(canonicalUrl(url)).toBe(expected);
    }
  });

  it("rejects links that are not web addresses", () => {
    expect(normalizeArticle({ title: "x", url: "javascript:alert(1)" }, "general", now)).toBeNull();
  });

  it("turns HTML into plain text", () => {
    expect(toPlainText("<p>Fish &amp; chips</p><script>bad()</script><p>It&#8217;s <b>on</b></p>")).toBe("Fish & chips\n\nIt’s on");
  });

  it("does not accept publication dates in the future", () => {
    expect(make("Later", "https://e.com/l", "general", { publishedAt: "2030-01-01" }).publishedAt).toBe(now.toISOString());
  });
});

describe("merging", () => {
  it("removes duplicates by address and by headline, and prefers a specific category", () => {
    const merged = mergeArticles(
      [make("Chip maker grows", "https://e.com/1")],
      [make("Chip maker grows", "https://e.com/1?utm_source=a", "technology"), make("Chip Maker Grows!", "https://copy.com/9", "business")],
      options,
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ url: "https://e.com/1", category: "technology" });
  });

  it("drops old stories", () => {
    expect(mergeArticles([make("Old", "https://e.com/o", "general", { publishedAt: "2026-12-01" })], [], options)).toEqual([]);
  });
});

describe("queries", () => {
  const articles = [
    make("Ministers meet Ana Silva in Lisbon", "https://a.com/1", "politics", { source: "A" }),
    make("Crowds greet Ana Silva at the port", "https://b.com/2", "general", { source: "B" }),
    make("Tidal power station opens", "https://c.com/3", "science", { description: "Silva attended." }),
  ];

  it("requires every term and ranks headline matches first", () => {
    expect(searchArticles(articles, "silva").map((a) => a.url)).toHaveLength(3);
    expect(searchArticles(articles, "silva").at(-1)?.url).toBe("https://c.com/3");
    expect(searchArticles(articles, "silva lisb").map((a) => a.url)).toEqual(["https://a.com/1"]);
    expect(searchArticles(articles, "(*[")).toEqual([]);
  });

  it("pages and filters", () => {
    expect(queryArticles(articles, { page: 1, limit: 2 })).toMatchObject({ total: 3, hasMore: true });
    expect(queryArticles(articles, { page: 2, limit: 2 })).toMatchObject({ hasMore: false });
    expect(queryArticles(articles, { category: "science" }).total).toBe(1);
  });

  it("finds names shared between publishers", () => {
    expect(trendingTopics(articles)[0]).toEqual({ label: "Ana Silva", count: 2, sources: 2 });
  });

  it("uses each story once at the top of the front page", () => {
    const many = Array.from({ length: 40 }, (_, i) => make(`Headline number ${i}`, `https://e.com/${i}`));
    const home = buildHome(many, now.getTime());
    const ids = [home.featured, home.breaking, home.headlines, home.trending, home.latest].flat().map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("links", () => {
  it("finds the id again from a story's address", () => {
    const article = make("Don’t panic: it’s “fine”", "https://e.com/p");
    expect(articlePath(article)).toBe(`/article/dont-panic-its-fine-${article.id}`);
    expect(articleIdFromSlug(articlePath(article))).toBe(article.id);
    expect(articleIdFromSlug("nonsense")).toBeNull();
  });
});

describe("providers", () => {
  const settings = { apiKey: "secret", baseUrl: null, language: "en", requestTimeoutMs: 1000 };
  const signal = new AbortController().signal;

  it("reads NewsData v2 responses, drops paid-plan notices and keeps the key out of the address", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        status: "success",
        results: [{
          title: "T", meta_description: "D", content: "ONLY AVAILABLE IN PAID PLANS", url: "https://e.com/1", published_at: "2026-10-22T06:15:00Z",
          creator: ["Jane Doe"], media: { image_url: "https://e.com/i.jpg" }, source: { name: "E", url: "https://e.com" },
        }],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const [item] = await createNewsDataProvider(settings).fetchCategory("general", signal);
    expect(item).toMatchObject({ content: null, author: "Jane Doe", image: "https://e.com/i.jpg", source: "E" });
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("secret");
  });

  it("marks quota errors as fatal", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 429, headers: { "Retry-After": "120" } })));
    await expect(createGNewsProvider(settings).fetchCategory("politics", signal)).rejects.toMatchObject({ fatal: true, retryAfterMs: 120_000 });
  });

  it("reads RSS with CDATA, entities and media", () => {
    const xml = `<rss><channel><item><title><![CDATA[A & B]]></title><link>https://e.com/1</link><description>&lt;p&gt;One&lt;/p&gt;</description>
      <media:content url="https://i/s.jpg" width="140"/><media:content url="https://i/l.jpg" width="700"/></item></channel></rss>`;
    const [item] = parseFeed(xml, { source: "E", home: "https://e.com", url: "" });
    expect(item).toMatchObject({ title: "A & B", image: "https://i/l.jpg" });
    expect(toPlainText(item.description)).toBe("One");
  });
});

describe("image addresses", () => {
  it("tries a smaller New York Times picture first and ends with the original", () => {
    const original = "https://static01.nyt.com/images/a/a-mediumSquareAt3X.jpg";
    expect(imageCandidates(original).map((c) => c.src)).toEqual([original.replace("mediumSquareAt3X", "jumbo"), original, original]);
    expect(imageCandidates(original).at(-1)?.optimize).toBe(false);
    expect(imageCandidates("https://unknown.example/a.jpg")).toEqual([{ src: "https://unknown.example/a.jpg", optimize: false }]);
  });
});

describe("file store", () => {
  it("gives the lock to one caller and only lets the owner release it", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "donkey-"));
    const store = createFileStore(dir);
    const tokens = await Promise.all([store.acquireLock(5000), store.acquireLock(5000), store.acquireLock(5000)]);
    const held = tokens.filter(Boolean);
    expect(held).toHaveLength(1);
    await store.releaseLock("someone-else");
    expect(await store.acquireLock(5000)).toBeNull();
    await store.releaseLock(held[0]!);
    expect(await store.acquireLock(5000)).not.toBeNull();
    await rm(dir, { recursive: true });
  });
});
