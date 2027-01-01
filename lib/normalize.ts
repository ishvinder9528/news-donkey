import { createHash } from "node:crypto";
import type { Article, Category } from "@/types/news";

const TRACKING_PARAM = /^(utm_|at_|fbclid|gclid|mc_|ns_|cmp$|cid$|ref$|source$|traffic_source$|partner$|smid$)/i;

/** One address per story: no tracking parameters, fragments, "www." or trailing slash. */
export function canonicalUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  const host = url.host.replace(/^www\./, "");
  const path = url.pathname.replace(/\/+$/, "");
  return `https://${host}${path}${url.search}`;
}

export function articleId(canonical: string): string {
  return createHash("sha256").update(canonical).digest("hex").slice(0, 16);
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const point = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

/** HTML to plain text. Paragraph breaks are kept as blank lines. Output is only ever rendered as text. */
export function toPlainText(html: string | null | undefined): string | null {
  if (!html) return null;
  const text = decodeEntities(
    html
      .replace(/<(script|style|figure)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<a\b[^>]*>\s*(continue reading|read more)[\s\S]*?<\/a>/gi, "")
      .replace(/<\/(p|div|h\d|li|blockquote)>|<br\s*\/?>/gi, "\n\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[\u200b\ufeff]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{2,}/g, "\n\n")
    .trim();
  return text || null;
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40)).trimEnd()}…`;
}

function httpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.protocol = "https:";
    return url.toString();
  } catch {
    return null;
  }
}

export interface RawArticle {
  title?: string | null;
  description?: string | null;
  content?: string | null;
  image?: string | null;
  source?: string | null;
  sourceUrl?: string | null;
  author?: string | null;
  publishedAt?: string | null;
  url?: string | null;
}

/** Returns null when an item lacks what a story needs: a headline, a link and a source. */
export function normalizeArticle(raw: RawArticle, category: Category, now: Date): Article | null {
  const title = toPlainText(raw.title)?.replace(/\s+/g, " ");
  const canonical = raw.url ? canonicalUrl(raw.url) : null;
  if (!title || !canonical || !raw.url) return null;

  const paragraphs = toPlainText(raw.description)?.split("\n\n") ?? [];
  const description = paragraphs[0] ? clip(paragraphs[0], 320) : null;
  // Some feeds put several paragraphs in the description; keep the rest as body text.
  const body = toPlainText(raw.content) ?? (paragraphs.length > 1 ? paragraphs.slice(1).join("\n\n") : null);
  const content = body && body !== description && body.length > 80 ? clip(body, 1800) : null;

  const published = raw.publishedAt ? new Date(raw.publishedAt) : now;
  const time = Number.isNaN(published.getTime()) ? now.getTime() : Math.min(published.getTime(), now.getTime());

  return {
    id: articleId(canonical),
    title: clip(title, 220),
    description,
    content,
    image: httpsUrl(raw.image),
    source: toPlainText(raw.source) ?? new URL(canonical).hostname,
    sourceUrl: httpsUrl(raw.sourceUrl),
    category,
    author: toPlainText(raw.author)?.replace(/\s+/g, " ") ?? null,
    publishedAt: new Date(time).toISOString(),
    fetchedAt: now.toISOString(),
    url: raw.url.trim(),
  };
}

const titleKey = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * Combines stored and newly fetched stories. Duplicates are matched by canonical
 * URL (the id) and by identical headline, which catches syndicated copies.
 */
export function mergeArticles(
  existing: Article[],
  incoming: Article[],
  options: { now: Date; retentionMs: number; maxPerCategory: number },
): Article[] {
  const byId = new Map<string, Article>();
  const idByTitle = new Map<string, string>();

  for (const article of [...existing, ...incoming]) {
    const key = titleKey(article.title);
    const id = byId.has(article.id) ? article.id : idByTitle.get(key);
    const known = id ? byId.get(id) : undefined;
    if (!known) {
      byId.set(article.id, article);
      idByTitle.set(key, article.id);
      continue;
    }
    byId.set(known.id, {
      ...known,
      // The same URL again may be a corrected headline. A different URL is a copy: keep the original.
      ...(known.id === article.id ? { title: article.title, description: article.description ?? known.description } : {}),
      image: known.image ?? article.image,
      content: known.content ?? article.content,
      // "General" is the catch-all, so a specific category wins.
      category: known.category === "general" ? article.category : known.category,
    });
  }

  const cutoff = options.now.getTime() - options.retentionMs;
  const perCategory = new Map<Category, number>();
  return [...byId.values()]
    .filter((a) => Date.parse(a.publishedAt) >= cutoff)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter((a) => {
      const count = (perCategory.get(a.category) ?? 0) + 1;
      perCategory.set(a.category, count);
      return count <= options.maxPerCategory;
    });
}
