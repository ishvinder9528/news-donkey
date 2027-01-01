"use client";

import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { RowCard } from "@/components/news/article-card";
import { MessageState } from "@/components/news/message-state";
import { GridSkeleton } from "@/components/news/skeletons";
import { TimeAgo } from "@/components/news/time-ago";
import { Button } from "@/components/ui/button";
import { clearLibrary, removeFromLibrary, useLibrary, type LibraryName } from "@/hooks/use-library";

const COPY = {
  bookmarks: {
    empty: "Nothing saved yet",
    hint: "Press the bookmark on any story to keep it here.",
    verb: "Saved",
    clear: "Remove all",
    confirm: "Remove all saved stories?",
  },
  history: {
    empty: "No stories read yet",
    hint: "Stories you open will be listed here.",
    verb: "Read",
    clear: "Clear history",
    confirm: "Clear your reading history?",
  },
} satisfies Record<LibraryName, unknown>;

const action = "inline-flex h-9 items-center gap-1 rounded-full px-3 font-medium transition-colors hover:bg-card hover:text-foreground";

export function LibraryList({ name }: { name: LibraryName }) {
  const items = useLibrary(name);
  const copy = COPY[name];

  if (!items) {
    return (
      <GridSkeleton count={3} />
    );
  }
  if (items.length === 0) {
    return (
      <MessageState title={copy.empty} actions={<Button asChild className="h-12 px-6 text-base"><Link href="/latest">Browse the latest</Link></Button>}>
        {copy.hint}
      </MessageState>
    );
  }
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-muted-foreground">
        <p>{items.length} {items.length === 1 ? "story" : "stories"}, kept in this browser only</p>
        <Button variant="outline" className="h-10 bg-card px-4" onClick={() => window.confirm(copy.confirm) && clearLibrary(name)}>{copy.clear}</Button>
      </div>
      <ul className="grid gap-x-4 gap-y-6 md:grid-cols-2">
        {items.map((article) => (
          <li key={article.id} className="flex flex-col">
            <div className="flex-1"><RowCard article={article} /></div>
            <div className="mt-2 flex flex-wrap items-center gap-x-1 px-2 text-sm text-muted-foreground">
              <span className="mr-auto">{copy.verb} <TimeAgo date={article.at} /></span>
              {/* Stories leave News Donkey after a week, but this link keeps working. */}
              <a href={article.url} target="_blank" rel="noopener noreferrer" className={action}>
                Original <span className="sr-only">at {article.source}</span><ArrowUpRight className="size-3.5" aria-hidden />
              </a>
              <button type="button" onClick={() => removeFromLibrary(name, article.id)} aria-label={`Remove “${article.title}”`} className={action}>
                <X className="size-3.5" aria-hidden /> Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
