import { LiveStatus } from "@/components/layout/live-status";
import { CATEGORY_META } from "@/config/categories";
import { hueStyle } from "@/lib/hue";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/news";
import { CategoryIcon } from "./category";

/** Page title. Section pages get a panel in their own colour. */
export function PageHeader({ title, children, category, live }: {
  title: string;
  children?: React.ReactNode;
  category?: Category;
  live?: boolean;
}) {
  return (
    <div
      style={category && hueStyle(CATEGORY_META[category].hue)}
      className={cn(
        "relative mb-6 overflow-hidden",
        category ? "hue mt-6 rounded-4xl bg-tint p-6 pt-16 text-tint-foreground sm:p-10 sm:pt-28" : "pt-10 pb-2 sm:pt-14",
      )}
    >
      {category && <CategoryIcon category={category} className="absolute -top-8 -right-8 size-64 opacity-15 [stroke-width:1] sm:size-80" />}
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-5xl leading-none font-bold tracking-tighter sm:text-7xl">{title}</h1>
          {children && <p className={cn("mt-4 max-w-prose text-lg", !category && "text-muted-foreground")}>{children}</p>}
        </div>
        {live && <LiveStatus />}
      </div>
    </div>
  );
}
