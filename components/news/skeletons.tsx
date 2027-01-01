import { Skeleton } from "@/components/ui/skeleton";

export function CardSkeleton() {
  return (
    <div className="rounded-3xl bg-card p-2.5">
      <Skeleton className="aspect-[16/10] rounded-2xl" />
      <div className="px-2.5 pt-4 pb-2.5">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="mt-2 h-5 w-2/3" />
        <Skeleton className="mt-6 h-6 w-1/2 rounded-full" />
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading stories" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => <CardSkeleton key={i} />)}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading the front page">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[19rem_19rem]">
        <Skeleton className="min-h-[28rem] rounded-4xl bg-card sm:col-span-2 lg:row-span-2" />
        <Skeleton className="min-h-72 rounded-4xl bg-card" />
        <Skeleton className="min-h-72 rounded-4xl bg-card" />
        <Skeleton className="min-h-72 rounded-4xl bg-card sm:col-span-2" />
      </div>
      <div className="mt-16"><GridSkeleton count={3} /></div>
    </div>
  );
}

export function ArticleSkeleton() {
  return (
    <div role="status" aria-label="Loading the story">
      <Skeleton className="h-[28rem] rounded-4xl bg-card sm:h-[34rem]" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-72 rounded-4xl bg-card" />
        <Skeleton className="h-72 rounded-4xl bg-card" />
      </div>
    </div>
  );
}
