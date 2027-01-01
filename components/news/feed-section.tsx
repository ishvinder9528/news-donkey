import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getNews } from "@/services/news";
import { queryArticles } from "@/services/queries";
import type { Category } from "@/types/news";
import { ArticleFeed } from "./article-feed";
import { MessageState } from "./message-state";

type Param = string | string[] | undefined;
export const firstParam = (value: Param): string | undefined => (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) || undefined;

export function pageParam(value: Param): number {
  const page = Number(firstParam(value));
  return Number.isInteger(page) && page > 0 && page <= 1000 ? page : 1;
}

/** Server-rendered first page of a filtered feed, with its empty state. */
export async function FeedSection({ basePath, category, source, page, showCategory }: {
  basePath: string;
  category?: Category;
  source?: string;
  page: number;
  showCategory?: boolean;
}) {
  const { articles } = await getNews();
  const initial = queryArticles(articles, { category, source, page });
  if (initial.items.length === 0) {
    return (
      <MessageState
        title={page > 1 ? "You've reached the end" : "No stories here yet"}
        actions={<Button asChild className="h-12 px-6 text-base"><Link href={page > 1 ? basePath : "/"}>{page > 1 ? "Back to the newest" : "Go to the front page"}</Link></Button>}
      >
        {page > 1 ? "There are no more stories on this page." : "New stories are added every hour."}
      </MessageState>
    );
  }
  const params: Record<string, string> = {};
  if (category) params.category = category;
  if (source) params.source = source;
  // The key starts a fresh feed when the filter or the stored news changes.
  return (
    <ArticleFeed
      key={`${category}|${source}|${page}|${initial.items[0].id}`}
      initial={initial}
      params={params}
      basePath={basePath}
      showCategory={showCategory}
    />
  );
}
