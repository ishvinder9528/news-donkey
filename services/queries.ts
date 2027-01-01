import { PAGE_SIZE } from "@/config/site";
import { CATEGORIES, type Article, type ArticleCard, type ArticlePage, type Category, type Suggestions, type Topic } from "@/types/news";

/** Pure functions over the stored articles. Nothing here can reach the network. */

const HOUR = 3_600_000;
const STOP_WORDS = new Set(
  ("a an and are as at be been but by can could day days did do does first for from get had has have he her here his how i if in " +
    "inside into is it its just last may more most my new news no not now of off on one or our out over people review says she " +
    "should six so some take than that the their them then there these they this three time to top two up us was watch we week were what when " +
    "where which who why will with world would year years you your").split(" "),
);

export function toCard(article: Article): ArticleCard {
  const { id, title, description, image, source, sourceUrl, category, publishedAt, url } = article;
  return { id, title, description, image, source, sourceUrl, category, publishedAt, url };
}

const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Every search term must match the start of a word. Headline matches rank highest. */
export function searchArticles(articles: Article[], query: string): Article[] {
  const terms = [...new Set(words(query))].slice(0, 8);
  if (terms.length === 0) return [];
  return articles
    .map((article) => {
      const title = words(article.title);
      const rest = words(`${article.description ?? ""} ${article.source} ${article.category}`);
      let score = 0;
      for (const term of terms) {
        if (title.includes(term)) score += 6;
        else if (title.some((w) => w.startsWith(term))) score += 4;
        else if (rest.some((w) => w.startsWith(term))) score += 1;
        else return { article, score: 0 };
      }
      return { article, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.article.publishedAt.localeCompare(a.article.publishedAt))
    .map((r) => r.article);
}

export interface ArticleQuery {
  category?: Category;
  source?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export function queryArticles(articles: Article[], query: ArticleQuery): ArticlePage {
  const { category, source, q, page = 1, limit = PAGE_SIZE } = query;
  let matches = q ? searchArticles(articles, q) : articles;
  if (category) matches = matches.filter((a) => a.category === category);
  if (source) matches = matches.filter((a) => a.source === source);
  const end = page * limit;
  return {
    items: matches.slice(end - limit, end).map(toCard),
    page,
    total: matches.length,
    hasMore: end < matches.length,
  };
}

/**
 * Remembers a result per article list. The stored list is replaced, never changed,
 * so this does the analysis once per refresh instead of once per page view.
 */
function oncePerList<T>(compute: (articles: Article[]) => T, maxAgeMs = Infinity): (articles: Article[]) => T {
  const results = new WeakMap<Article[], { value: T; at: number }>();
  return (articles) => {
    const known = results.get(articles);
    if (known && Date.now() - known.at < maxAgeMs) return known.value;
    const value = compute(articles);
    results.set(articles, { value, at: Date.now() });
    return value;
  };
}

const MAX_TOPICS = 40;

/** Names and phrases that appear in several current headlines, ranked by how many publishers use them. */
export const trendingTopics = (articles: Article[], limit = 10): Topic[] => allTopics(articles).slice(0, limit);

const allTopics = oncePerList((articles: Article[]): Topic[] => {
  const candidates = new Set<string>();
  for (const { title } of articles) {
    const all = title.split(/\s+/);
    const capitals = all.slice(1).filter((w) => /^\p{Lu}/u.test(w)).length;
    // In Title Case headlines capitals say nothing about names, so learn phrases from the others.
    if (all.length < 4 || capitals / (all.length - 1) > 0.55) continue;
    for (const match of title.matchAll(/(?<=[\s‘“'"(])\p{Lu}[\p{L}\p{N}-]*(?:\s\p{Lu}[\p{L}\p{N}-]*){0,2}/gu)) {
      const phrase = match[0].replace(/[’']s$/, "");
      const usable = phrase.split(" ").every((w) => !STOP_WORDS.has(w.toLowerCase()));
      if (usable && phrase.length > 2) candidates.add(phrase);
    }
  }

  const titles = articles.map((a) => ({ source: a.source, text: ` ${words(a.title).join(" ")} ` }));
  const topics = [...candidates]
    .map((label) => {
      const key = ` ${words(label).join(" ")} `;
      const hits = titles.filter((t) => t.text.includes(key));
      return { label, count: hits.length, sources: new Set(hits.map((h) => h.source)).size };
    })
    .filter((t) => t.count >= 2)
    .sort((a, b) => b.sources * 2 + b.count - (a.sources * 2 + a.count) || b.label.length - a.label.length);

  const chosen: Topic[] = [];
  for (const topic of topics) {
    const overlaps = chosen.some((c) => {
      const a = c.label.toLowerCase();
      const b = topic.label.toLowerCase();
      return a.includes(b) || b.includes(a);
    });
    if (!overlaps) chosen.push(topic);
    if (chosen.length === MAX_TOPICS) break;
  }
  return chosen;
});

const mentions = (article: Article, topic: Topic) =>
  ` ${words(article.title).join(" ")} `.includes(` ${words(topic.label).join(" ")} `);

/** Recent stories about the topics most publishers are covering, at most two per topic. */
export function trendingArticles(articles: Article[], topics: Topic[], nowMs: number): Article[] {
  const perTopic = new Map<string, number>();
  return articles
    .map((article) => {
      const matched = topics.filter((t) => mentions(article, t));
      const weight = matched.reduce((sum, t) => sum + t.sources * 2 + t.count, 0);
      const age = Math.max(0, nowMs - Date.parse(article.publishedAt)) / HOUR;
      return { article, topic: matched[0]?.label, score: weight / (1 + age / 12) };
    })
    .filter((r) => r.topic && r.score > 0)
    .sort((a, b) => b.score - a.score)
    .filter((r) => {
      const count = (perTopic.get(r.topic!) ?? 0) + 1;
      perTopic.set(r.topic!, count);
      return count <= 2;
    })
    .map((r) => r.article);
}

/** Alternates between publishers, so one prolific feed cannot fill a section. Keeps recency order within each. */
export function mixSources(articles: Article[]): Article[] {
  const queues = new Map<string, Article[]>();
  for (const a of articles) queues.set(a.source, [...(queues.get(a.source) ?? []), a]);
  const mixed: Article[] = [];
  for (let i = 0; mixed.length < articles.length; i++) {
    for (const queue of queues.values()) if (queue[i]) mixed.push(queue[i]);
  }
  return mixed;
}

export function countSources(articles: Article[]) {
  const sources = new Map<string, { name: string; url: string | null; count: number }>();
  for (const a of articles) {
    const entry = sources.get(a.source) ?? { name: a.source, url: a.sourceUrl, count: 0 };
    entry.count += 1;
    sources.set(a.source, entry);
  }
  return [...sources.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function relatedArticles(articles: Article[], article: Article, limit = 4): Article[] {
  const own = new Set(words(article.title).filter((w) => w.length > 3 && !STOP_WORDS.has(w)));
  return articles
    .filter((a) => a.id !== article.id)
    .map((a) => {
      const shared = new Set(words(`${a.title} ${a.description ?? ""}`).filter((w) => own.has(w))).size;
      return { a, score: shared * 2 + (a.category === article.category ? 1 : 0) };
    })
    .filter((r) => r.score > 0)
    .sort((x, y) => y.score - x.score || y.a.publishedAt.localeCompare(x.a.publishedAt))
    .slice(0, limit)
    .map((r) => r.a);
}

export function suggest(articles: Article[], query: string): Suggestions {
  const text = query.trim().toLowerCase();
  if (text.length < 2) return { topics: [], articles: [] };
  return {
    topics: trendingTopics(articles, MAX_TOPICS)
      .map((t) => t.label)
      .filter((label) => words(label).some((w) => w.startsWith(text)) || label.toLowerCase().startsWith(text))
      .slice(0, 3),
    articles: searchArticles(articles, query)
      .slice(0, 5)
      .map(({ id, title, source }) => ({ id, title, source })),
  };
}

const BREAKING_WINDOW = 3 * HOUR;
const FRONT_PAGE: Category[] = ["general", "politics", "business"];

/** Lays out the front page. Each story is used once across the top sections. */
export function buildHome(articles: Article[], nowMs = Date.now()) {
  const used = new Set<string>();
  const take = (pool: Article[], count: number) => {
    const picked = pool.filter((a) => !used.has(a.id)).slice(0, count);
    for (const a of picked) used.add(a.id);
    return picked.map(toCard);
  };

  const topics = trendingTopics(articles.filter((a) => nowMs - Date.parse(a.publishedAt) < 72 * HOUR));
  const trending = trendingArticles(articles, topics, nowMs);
  const front = articles.filter((a) => FRONT_PAGE.includes(a.category));
  const frontMixed = mixSources(front);

  const featured = take(
    [
      ...trending.filter((a) => a.image && a.description && FRONT_PAGE.includes(a.category)),
      ...frontMixed.filter((a) => a.image),
      ...articles,
    ],
    3,
  );
  const breaking = take([...front, ...articles], 3);
  const headlines = take([...frontMixed.filter((a) => a.image), ...frontMixed, ...articles], 6);
  const trendingCards = take([...trending, ...mixSources(articles)], 5);
  const latest = take(articles, 6);
  const sections = CATEGORIES.map((category) => {
    const pool = mixSources(articles.filter((a) => a.category === category));
    // Shown as a row of picture cards, so stories with an image go first.
    return { category, articles: take([...pool.filter((a) => a.image), ...pool], 8) };
  }).filter((s) => s.articles.length > 0);

  return {
    featured,
    breaking,
    /** Only recent stories may be called "breaking"; otherwise the strip says "Just in". */
    isBreaking: breaking.length > 0 && nowMs - Date.parse(breaking[0].publishedAt) < BREAKING_WINDOW,
    headlines,
    trending: trendingCards,
    latest,
    sections,
    topics,
    sources: countSources(articles).slice(0, 12),
  };
}

/** The front page, rebuilt at most once a minute (rankings depend on the age of each story). */
export const getHome = oncePerList((articles) => buildHome(articles), 60_000);
