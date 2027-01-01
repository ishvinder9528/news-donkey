import Link from "next/link";
import { articlePath } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ArticleCard as Article } from "@/types/news";
import { BookmarkButton } from "./bookmark-button";
import { CategoryChip } from "./category";
import { NewsImage } from "./news-image";
import { SourceAvatar } from "./source-avatar";
import { TimeAgo } from "./time-ago";

function Headline({ article, as: Tag = "h3", className }: { article: Article; as?: "h2" | "h3"; className?: string }) {
  return (
    <Tag className={cn("font-semibold tracking-tight", className)}>
      {/* The link's ::after covers the whole card, so the card is one click target. */}
      <Link href={articlePath(article)} className="after:absolute after:inset-0 after:rounded-[inherit]">
        {article.title}
      </Link>
    </Tag>
  );
}

function Byline({ article, light }: { article: Article; light?: boolean }) {
  return (
    <p className={cn("flex min-w-0 items-center gap-2 text-sm", light ? "text-white/80" : "text-muted-foreground")}>
      <SourceAvatar name={article.source} />
      <span className={cn("truncate font-medium", light ? "text-white" : "text-foreground")}>{article.source}</span>
      <span className="shrink-0"><TimeAgo date={article.publishedAt} /></span>
    </p>
  );
}

const zoom = "transition-transform duration-700 ease-out group-hover:scale-105";

/** Headline over a full picture. The top stories. */
export function OverlayCard({ article, large, className }: { article: Article; large?: boolean; className?: string }) {
  return (
    <article className={cn("group lift relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-4xl bg-[#15181d] text-white", className)}>
      <NewsImage
        src={article.image}
        category={article.category}
        sizes={large ? "(min-width: 1024px) 660px, 100vw" : "(min-width: 1024px) 660px, (min-width: 640px) 50vw, 100vw"}
        eager={large}
        className={zoom}
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/45 via-55% to-black/10" aria-hidden />
      <div className="absolute inset-x-5 top-5 flex items-center justify-between sm:inset-x-6 sm:top-6">
        <CategoryChip category={article.category} />
        <BookmarkButton article={article} variant="float" />
      </div>
      <div className={cn("relative pt-24", large ? "p-6 sm:p-8" : "p-5 sm:p-6")}>
        <Headline article={article} as="h2" className={large ? "text-3xl leading-[1.1] sm:text-4xl xl:text-5xl" : "line-clamp-3 text-xl leading-snug"} />
        {large && article.description && <p className="mt-3 line-clamp-2 max-w-xl text-base leading-relaxed text-white/80 max-sm:hidden">{article.description}</p>}
        <div className="mt-4"><Byline article={article} light /></div>
      </div>
    </article>
  );
}

/** Picture card for grids, feeds and carousels. */
export function StandardCard({ article, showCategory, summary = true }: { article: Article; showCategory?: boolean; summary?: boolean }) {
  return (
    <article className="group lift relative flex h-full flex-col rounded-3xl bg-card p-2.5">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
        <NewsImage src={article.image} category={article.category} sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw" className={zoom} />
        {showCategory && <CategoryChip category={article.category} className="absolute top-3 left-3" />}
        <BookmarkButton article={article} variant="float" className="absolute top-2.5 right-2.5" />
      </div>
      <div className="flex flex-1 flex-col px-2.5 pt-4 pb-2.5">
        <Headline article={article} className="line-clamp-3 text-lg leading-snug" />
        {summary && article.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{article.description}</p>}
        <div className="mt-auto pt-4"><Byline article={article} /></div>
      </div>
    </article>
  );
}

/** Small picture beside the headline. */
export function RowCard({ article }: { article: Article }) {
  return (
    <article className="group lift relative flex h-full gap-4 rounded-3xl bg-card p-2.5">
      <div className="relative min-h-28 w-28 shrink-0 self-stretch overflow-hidden rounded-2xl sm:w-36">
        <NewsImage src={article.image} category={article.category} sizes="160px" className={zoom} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1.5 pr-1.5">
        <Headline article={article} className="line-clamp-3 text-base leading-snug sm:text-lg" />
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Byline article={article} />
          <BookmarkButton article={article} className="max-sm:hidden" />
        </div>
      </div>
    </article>
  );
}

/** Headline only, for dense lists inside a panel. */
export function TextCard({ article, className }: { article: Article; className?: string }) {
  return (
    <article className="group relative min-w-0 rounded-2xl">
      <Headline article={article} className={cn("line-clamp-3 leading-snug group-hover:underline group-hover:decoration-hay group-hover:decoration-2 group-hover:underline-offset-4", className)} />
      <div className="mt-2"><Byline article={article} /></div>
    </article>
  );
}
