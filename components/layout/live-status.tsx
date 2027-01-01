import { Suspense } from "react";
import { TimeAgo } from "@/components/news/time-ago";
import { Skeleton } from "@/components/ui/skeleton";
import { getNews } from "@/services/news";
import { RefreshButton } from "./refresh-button";

/** When the news was last updated, with the refresh button. */
export function LiveStatus() {
  return (
    <Suspense fallback={<Skeleton className="h-12 w-64 rounded-full" />}>
      <Status />
    </Suspense>
  );
}

async function Status() {
  const { lastUpdated } = await getNews();
  return (
    <div className="inline-flex items-center gap-3 rounded-full bg-card p-1.5 pl-4 text-sm text-muted-foreground">
      <span className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
        {lastUpdated ? <span>Updated <TimeAgo date={lastUpdated} /></span> : "Sample stories"}
      </span>
      <RefreshButton />
    </div>
  );
}
