import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RecentlyViewed } from "@/components/library/recently-viewed";
import { RecordView } from "@/components/library/record-view";
import { StandardCard } from "@/components/news/article-card";
import { BookmarkButton } from "@/components/news/bookmark-button";
import { CategoryChip } from "@/components/news/category";
import { NewsImage } from "@/components/news/news-image";
import { Loading, Reveal } from "@/components/news/reveal";
import { SectionHeading } from "@/components/news/section-heading";
import { ArticleSkeleton } from "@/components/news/skeletons";
import { ShareMenu } from "@/components/news/share-menu";
import { SourceAvatar } from "@/components/news/source-avatar";
import { TimeAgo } from "@/components/news/time-ago";
import { Button } from "@/components/ui/button";
import { CATEGORY_META } from "@/config/categories";
import { site } from "@/config/site";
import { articleIdFromSlug, articlePath, fullDate } from "@/lib/format";
import { getNews } from "@/services/news";
import { relatedArticles, toCard } from "@/services/queries";

type Props = PageProps<"/article/[slug]">;

async function findArticle(params: Props["params"]) {
  const { slug } = await params;
  const id = articleIdFromSlug(slug);
  const { articles } = await getNews();
  const article = id ? articles.find((a) => a.id === id) : undefined;
  return article ? { article, articles } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await findArticle(params);
  if (!found) return { title: "Story not found" };
  const { article } = found;
  const description = article.description ?? `From ${article.source}`;
  const url = articlePath(article);
  return {
    title: article.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: article.title,
      description,
      url,
      publishedTime: article.publishedAt,
      section: CATEGORY_META[article.category].label,
      ...(article.image ? { images: [article.image] } : {}),
    },
  };
}

export default function ArticlePage({ params }: Props) {
  return (
    <div className="page-width pt-6">
      <Suspense fallback={<Loading><ArticleSkeleton /></Loading>}>
        <Reveal><Story params={params} /></Reveal>
      </Suspense>
    </div>
  );
}

async function Story({ params }: Pick<Props, "params">) {
  const found = await findArticle(params);
  if (!found) notFound();
  const { article, articles } = found;
  const related = relatedArticles(articles, article);
  const url = `${site.url}${articlePath(article)}`;
  const card = toCard(article);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.description ?? undefined,
    image: article.image ? [article.image] : undefined,
    datePublished: article.publishedAt,
    author: article.author ? { "@type": "Person", name: article.author } : undefined,
    publisher: { "@type": "Organization", name: article.source, url: article.sourceUrl ?? undefined },
    isBasedOn: article.url,
    mainEntityOfPage: url,
  };

  return (
    <>
      <RecordView article={card} />
      <script
        type="application/ld+json"
        // Headlines come from outside, so "<" is escaped to keep them inside the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article>
        <header className="relative isolate flex min-h-[28rem] flex-col justify-end overflow-hidden rounded-4xl bg-[#15181d] text-white sm:min-h-[36rem]">
          <NewsImage src={article.image} category={article.category} sizes="(min-width: 1344px) 1296px, 100vw" eager />
          <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/45 via-60% to-black/10" aria-hidden />
          <div className="relative max-w-5xl p-6 pt-32 sm:p-10">
            <Link href={`/category/${article.category}`} className="inline-block rounded-full"><CategoryChip category={article.category} /></Link>
            <h1 className="mt-5 text-3xl leading-[1.06] font-bold tracking-tight sm:text-5xl lg:text-6xl">{article.title}</h1>
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-white/80">
              <SourceAvatar name={article.source} className="size-9 text-xs" />
              <span className="font-semibold text-white">{article.source}</span>
              <span>{fullDate(article.publishedAt)}</span>
              <span>(<TimeAgo date={article.publishedAt} />)</span>
            </p>
          </div>
        </header>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_24rem]">
          <div className="rounded-4xl bg-card p-6 sm:p-10">
            <div className="max-w-[65ch]">
              {article.description && <p className="text-xl leading-relaxed font-medium sm:text-2xl sm:leading-relaxed">{article.description}</p>}
              {article.content && (
                <div className="mt-6 space-y-5 text-lg leading-relaxed">
                  {article.content.split("\n\n").map((paragraph, i) => <p key={i}>{paragraph}</p>)}
                </div>
              )}
              {article.author && <p className="mt-8 text-sm text-muted-foreground">By {article.author}</p>}
              {article.image && <p className="mt-2 text-sm text-muted-foreground">Image: {article.source}</p>}
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-4xl bg-hay p-6 text-hay-foreground">
              <p className="text-xl leading-snug font-semibold tracking-tight">Read the full story at {article.source}</p>
              <p className="mt-2 text-sm leading-relaxed opacity-80">
                {article.content ? "This page shows the extract the publisher provides." : "The publisher provides only a summary here."}
              </p>
              <Button asChild className="mt-5 h-13 w-full bg-hay-foreground text-base text-white hover:bg-hay-foreground/85">
                <a href={article.url} target="_blank" rel="noopener noreferrer">
                  Open original <ArrowUpRight aria-hidden /><span className="sr-only">(opens in a new tab)</span>
                </a>
              </Button>
            </div>
            <div className="flex gap-2 rounded-4xl bg-card p-4 *:flex-1 *:justify-center">
              <BookmarkButton article={card} variant="labelled" />
              <ShareMenu title={article.title} url={url} />
            </div>
          </aside>
        </div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-16">
          <SectionHeading id="related" title="Related stories" href={`/category/${article.category}`} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((a) => <StandardCard key={a.id} article={toCard(a)} summary={false} />)}
          </div>
        </section>
      )}
      <RecentlyViewed excludeId={article.id} />
    </>
  );
}
