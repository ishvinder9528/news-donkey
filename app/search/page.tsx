import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleFeed } from "@/components/news/article-feed";
import { firstParam, pageParam } from "@/components/news/feed-section";
import { MessageState } from "@/components/news/message-state";
import { PageHeader } from "@/components/news/page-header";
import { GridSkeleton } from "@/components/news/skeletons";
import { SearchBox } from "@/components/search/search-box";
import { CATEGORY_META, isCategory } from "@/config/categories";
import { cn } from "@/lib/utils";
import { getNews } from "@/services/news";
import { queryArticles, searchArticles, trendingTopics } from "@/services/queries";
import { CATEGORIES, type Category } from "@/types/news";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the latest news by keyword.",
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="page-width">
      <PageHeader title="Search" />
      <Suspense fallback={<GridSkeleton count={3} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const searchPath = (q: string, category?: Category) =>
  `/search?${new URLSearchParams({ q, ...(category ? { category } : {}) })}`;

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = await searchParams;
  const q = firstParam(params.q);
  const requested = firstParam(params.category);
  const category = isCategory(requested) ? requested : undefined;
  const { articles } = await getNews();

  const box = <div className="mb-8 max-w-2xl"><SearchBox key={q} defaultValue={q} autoFocus={!q} /></div>;
  if (!q) return <>{box}<Topics label="Trending now" topics={trendingTopics(articles, 12).map((t) => t.label)} /></>;

  const matches = searchArticles(articles, q);
  const counts = new Map(CATEGORIES.map((c) => [c, matches.filter((a) => a.category === c).length]));
  const initial = queryArticles(articles, { q, category, page: pageParam(params.page) });

  return (
    <>
      {box}
      {matches.length > 0 && (
        <nav aria-label="Filter results by section" className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Filter href={searchPath(q)} active={!category} label="All" count={matches.length} />
          {CATEGORIES.filter((c) => counts.get(c)).map((c) => (
            <Filter key={c} href={searchPath(q, c)} active={c === category} label={CATEGORY_META[c].label} count={counts.get(c)!} />
          ))}
        </nav>
      )}
      <h2 className="sr-only" role="status">{initial.total} results for {q}</h2>
      {initial.items.length > 0 ? (
        <ArticleFeed
          key={`${q}|${category}|${initial.page}`}
          initial={initial}
          params={{ q, ...(category ? { category } : {}) }}
          basePath="/search"
          showCategory
        />
      ) : (
        <>
          <MessageState title={`No stories match “${q}”`}>
            Try fewer or different words. Search covers stories from the past week.
          </MessageState>
          <Topics label="Or try a topic in the news" topics={trendingTopics(articles, 8).map((t) => t.label)} />
        </>
      )}
    </>
  );
}

function Filter({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn("block rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors", active ? "bg-foreground text-background" : "bg-card hover:bg-hay hover:text-hay-foreground")}
    >
      {label} <span className="font-normal tabular-nums opacity-75">{count}</span>
    </Link>
  );
}

function Topics({ label, topics }: { label: string; topics: string[] }) {
  if (topics.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold tracking-tight">{label}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {topics.map((t) => (
          <li key={t}>
            <Link href={searchPath(t)} className="block rounded-full bg-card px-4 py-2.5 text-sm font-medium transition-colors hover:bg-hay hover:text-hay-foreground">{t}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
