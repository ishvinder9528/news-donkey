import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FeedSection, firstParam, pageParam } from "@/components/news/feed-section";
import { PageHeader } from "@/components/news/page-header";
import { Loading, Reveal } from "@/components/news/reveal";
import { GridSkeleton } from "@/components/news/skeletons";

export const metadata: Metadata = {
  title: "Latest news",
  description: "Every story, newest first.",
  alternates: { canonical: "/latest" },
};

export default function LatestPage({ searchParams }: PageProps<"/latest">) {
  return (
    <div className="page-width">
      <PageHeader title="Latest news" live>Every story, newest first.</PageHeader>
      <Suspense fallback={<Loading><GridSkeleton /></Loading>}>
        <Reveal><Feed searchParams={searchParams} /></Reveal>
      </Suspense>
    </div>
  );
}

async function Feed({ searchParams }: Pick<PageProps<"/latest">, "searchParams">) {
  const params = await searchParams;
  const source = firstParam(params.source);
  return (
    <>
      {source && (
        <p className="mb-6 flex flex-wrap items-center gap-x-4">
          <span>Showing stories from <strong>{source}</strong></span>
          <Link href="/latest" className="rounded-full bg-card px-4 py-2 text-sm font-medium hover:bg-foreground hover:text-background">Show all sources</Link>
        </p>
      )}
      <FeedSection basePath="/latest" source={source} page={pageParam(params.page)} showCategory />
    </>
  );
}
