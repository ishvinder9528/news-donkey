import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({ id, title, href, icon }: { id: string; title: string; href?: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4">
      <h2 id={id} className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
        {icon}
        {title}
      </h2>
      {href && (
        <Link href={href} aria-label={`See all: ${title}`} className="group/more inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-card px-4 text-sm font-medium transition-colors hover:bg-foreground hover:text-background">
          See all
          <ArrowRight className="size-4 transition-transform group-hover/more:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
