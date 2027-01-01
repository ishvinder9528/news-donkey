"use client";

import { TextCard } from "@/components/news/article-card";
import { SectionHeading } from "@/components/news/section-heading";
import { useLibrary } from "@/hooks/use-library";

/** Shown only once the reader has opened something. */
export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const items = (useLibrary("history") ?? []).filter((a) => a.id !== excludeId).slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="recent" className="mt-16">
      <SectionHeading id="recent" title="Recently viewed" href="/history" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((a) => <div key={a.id} className="rounded-3xl bg-card p-5"><TextCard article={a} /></div>)}
      </div>
    </section>
  );
}
