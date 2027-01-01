export const CATEGORIES = [
  "general",
  "technology",
  "business",
  "sports",
  "entertainment",
  "health",
  "science",
  "politics",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** The stored article schema. Every provider is normalised into this shape. */
export interface Article {
  /** Stable hash of the canonical URL. */
  id: string;
  title: string;
  description: string | null;
  /** Only what the publisher supplied through the API or feed. Never generated. */
  content: string | null;
  image: string | null;
  source: string;
  sourceUrl: string | null;
  category: Category;
  author: string | null;
  /** ISO 8601 */
  publishedAt: string;
  /** ISO 8601 */
  fetchedAt: string;
  /** Link to the original article. */
  url: string;
}

/** What is sent to the browser for lists: everything except the body text. */
export type ArticleCard = Omit<Article, "content" | "fetchedAt" | "author">;

export type ProviderName = "newsdata" | "gnews" | "rss" | "sample";

/** The large JSON document. Written only after a successful fetch. */
export interface NewsSnapshot {
  /** Changes with every successful refresh; equals RefreshState.lastSuccessAt. */
  version: string;
  provider: ProviderName;
  articles: Article[];
}

/** The small JSON document that answers "are we due?" without loading the articles. */
export interface RefreshState {
  provider: ProviderName;
  lastSuccessAt: string | null;
  lastAttemptAt: string | null;
  /** Set after a failure. No external request is made before this time. */
  nextAttemptAt: string | null;
  consecutiveFailures: number;
  lastError: string | null;
  /** Requests spent per UTC day, so the free quota cannot be overrun. */
  budget: { day: string; used: number };
  categoryFetchedAt: Partial<Record<Category, string>>;
}

export interface ArticlePage {
  items: ArticleCard[];
  page: number;
  total: number;
  hasMore: boolean;
}

export interface Topic {
  label: string;
  count: number;
  sources: number;
}

export interface Suggestions {
  topics: string[];
  articles: Pick<ArticleCard, "id" | "title" | "source">[];
}
