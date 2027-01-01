"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ArticleCard, ArticlePage } from "@/types/news";
import { StandardCard } from "./article-card";

/**
 * A grid that loads more as the reader nears the end. The first page is rendered
 * on the server, and "Load more" is a real link, so it works without JavaScript
 * and search engines can follow it.
 */
export function ArticleFeed({ initial, params = {}, basePath, showCategory }: {
  initial: ArticlePage;
  params?: Record<string, string>;
  basePath: string;
  showCategory?: boolean;
}) {
  const [items, setItems] = useState<ArticleCard[]>(initial.items);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const query = new URLSearchParams(params).toString();

  const loadMore = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus("loading");
    try {
      const response = await fetch(`/api/news?${query}&page=${page + 1}`);
      if (!response.ok) throw new Error(String(response.status));
      const next = (await response.json()) as ArticlePage;
      // New stories may have shifted the pages since the last request.
      setItems((current) => {
        const known = new Set(current.map((a) => a.id));
        return [...current, ...next.items.filter((a) => !known.has(a.id))];
      });
      setPage(next.page);
      setHasMore(next.hasMore);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [page, query]);

  useEffect(() => {
    const target = sentinel.current;
    // After an error, wait for the reader to press the button instead of retrying in a loop.
    if (!target || !hasMore || status !== "idle") return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && void loadMore(), { rootMargin: "400px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loadMore, status]);

  const nextPage = `${basePath}?${query ? `${query}&` : ""}page=${page + 1}`;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((article) => <StandardCard key={article.id} article={article} showCategory={showCategory} />)}
      </div>
      <div ref={sentinel} className="mt-12 flex flex-col items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
        {status === "error" && <p>More stories couldn&apos;t be loaded. Check your connection and try again.</p>}
        {hasMore ? (
          <Button asChild variant="outline" className="h-12 bg-card px-7 text-base">
            <a
              href={nextPage}
              onClick={(event) => {
                event.preventDefault();
                void loadMore();
              }}
            >
              {status === "loading" && <Loader2 className="animate-spin" aria-hidden />}
              {status === "loading" ? "Loading" : status === "error" ? "Try again" : "Load more"}
            </a>
          </Button>
        ) : (
          items.length > 6 && <p>That&apos;s everything for now.</p>
        )}
      </div>
    </>
  );
}
