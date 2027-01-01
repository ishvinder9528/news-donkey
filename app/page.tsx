import type { Metadata } from "next";
import Link from "next/link";
import { Hash, TrendingUp } from "lucide-react";
import { Suspense } from "react";
import { LiveStatus } from "@/components/layout/live-status";
import { RecentlyViewed } from "@/components/library/recently-viewed";
import { OverlayCard, RowCard, StandardCard, TextCard } from "@/components/news/article-card";
import { Carousel } from "@/components/news/carousel";
import { CategoryIcon } from "@/components/news/category";
import { Loading, Reveal } from "@/components/news/reveal";
import { SectionHeading } from "@/components/news/section-heading";
import { HomeSkeleton } from "@/components/news/skeletons";
import { SourceAvatar } from "@/components/news/source-avatar";
import { TimeAgo } from "@/components/news/time-ago";
import { CATEGORY_META } from "@/config/categories";
import { site } from "@/config/site";
import { articlePath } from "@/lib/format";
import { hueStyle } from "@/lib/hue";
import { getNews } from "@/services/news";
import { getHome } from "@/services/queries";
import type { ArticleCard } from "@/types/news";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: site.url,
  potentialAction: {
    "@type": "SearchAction",
    target: `${site.url}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

export default function HomePage() {
  return (
    <div className="page-width">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="flex flex-wrap items-end justify-between gap-5 pt-8 pb-6 sm:pt-12">
        <h1 className="text-5xl leading-none font-bold tracking-tighter sm:text-7xl">Today&apos;s news</h1>
        <LiveStatus />
      </div>
      <Suspense fallback={<Loading><HomeSkeleton /></Loading>}>
        <Reveal><FrontPage /></Reveal>
      </Suspense>
    </div>
  );
}

async function FrontPage() {
  const { articles } = await getNews();
  const home = getHome(articles);
  const [lead, second, third] = home.featured;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[minmax(19rem,auto)_minmax(19rem,auto)]">
        {lead && <OverlayCard article={lead} large className="min-h-[30rem] sm:col-span-2 lg:row-span-2" />}
        {second && <OverlayCard article={second} />}
        <Breaking articles={home.breaking} isBreaking={home.isBreaking} />
        {third && <OverlayCard article={third} className="sm:col-span-2" />}
      </div>

      {home.topics.length > 0 && (
        <section aria-labelledby="topics" className="mt-6">
          <h2 id="topics" className="sr-only">Trending topics</h2>
          <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {home.topics.map((t) => (
              <li key={t.label}>
                <Link href={`/search?q=${encodeURIComponent(t.label)}`} className="flex h-11 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-medium whitespace-nowrap transition-colors hover:bg-hay hover:text-hay-foreground">
                  <Hash className="size-3.5 opacity-60" aria-hidden />
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-16 grid gap-x-4 gap-y-16 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="headlines" className="flex flex-col">
          <SectionHeading id="headlines" title="Top headlines" href="/category/general" />
          <div className="grid flex-1 auto-rows-fr gap-4 md:grid-cols-2">
            {home.headlines.map((a) => <RowCard key={a.id} article={a} />)}
          </div>
        </section>
        <section aria-labelledby="trending" className="flex flex-col rounded-4xl bg-card p-6">
          <h2 id="trending" className="flex items-center gap-3 text-2xl font-bold tracking-tight">
            <span className="grid size-10 place-items-center rounded-full bg-hay text-hay-foreground"><TrendingUp className="size-5" aria-hidden /></span>
            Trending
          </h2>
          <ol className="mt-4 flex flex-1 flex-col justify-between divide-y">
            {home.trending.map((a, i) => (
              <li key={a.id} className="flex gap-4 py-4 last:pb-0">
                <span aria-hidden className="w-5 shrink-0 text-lg font-bold text-muted-foreground tabular-nums">{i + 1}</span>
                <TextCard article={a} className="line-clamp-2" />
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="latest" className="mt-16">
        <SectionHeading id="latest" title="Latest news" href="/latest" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {home.latest.map((a) => <StandardCard key={a.id} article={a} showCategory />)}
        </div>
      </section>

      {home.sections.map(({ category, articles: stories }) => (
        <section key={category} aria-labelledby={category} className="mt-16">
          <SectionHeading
            id={category}
            title={CATEGORY_META[category].label}
            href={`/category/${category}`}
            icon={
              <span style={hueStyle(CATEGORY_META[category].hue)} className="hue grid size-11 place-items-center rounded-2xl bg-tint text-tint-foreground">
                <CategoryIcon category={category} className="size-5.5" />
              </span>
            }
          />
          <Carousel label={`${CATEGORY_META[category].label} stories`}>
            {stories.map((a) => <li key={a.id}><StandardCard article={a} summary={false} /></li>)}
          </Carousel>
        </section>
      ))}

      <RecentlyViewed />

      <section aria-labelledby="sources" className="mt-16">
        <SectionHeading id="sources" title="Popular sources" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {home.sources.map((s) => (
            <li key={s.name}>
              <Link href={`/latest?source=${encodeURIComponent(s.name)}`} className="lift flex h-full items-center gap-3 rounded-3xl bg-card p-3.5 max-sm:flex-col max-sm:items-start">
                <SourceAvatar name={s.name} className="size-11 text-sm" />
                <span className="min-w-0 max-w-full">
                  <span className="block truncate font-semibold">{s.name}</span>
                  <span className="text-sm text-muted-foreground">{s.count} {s.count === 1 ? "story" : "stories"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Breaking({ articles, isBreaking }: { articles: ArticleCard[]; isBreaking: boolean }) {
  return (
    <section aria-labelledby="breaking" className="flex flex-col rounded-4xl bg-hay p-6 text-hay-foreground">
      <h2 id="breaking" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
        <span className="relative flex size-2.5" aria-hidden>
          {isBreaking && <span className="absolute inset-0 animate-ping rounded-full bg-[#d92d20]" />}
          <span className="relative size-2.5 rounded-full bg-[#d92d20]" />
        </span>
        {isBreaking ? "Breaking" : "Just in"}
      </h2>
      <ul className="mt-2 flex flex-1 flex-col justify-between divide-y divide-black/12">
        {articles.map((a) => (
          <li key={a.id} className="py-3 last:pb-0">
            <Link href={articlePath(a)} className="block rounded-lg underline-offset-4 hover:underline">
              <span className="line-clamp-2 leading-snug font-semibold">{a.title}</span>
              <span className="mt-1 block text-sm opacity-75">{a.source}, <TimeAgo date={a.publishedAt} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
