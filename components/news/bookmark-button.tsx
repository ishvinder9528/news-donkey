"use client";

import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { addToLibrary, removeFromLibrary, useIsSaved } from "@/hooks/use-library";
import { cn } from "@/lib/utils";
import type { ArticleCard } from "@/types/news";

const VARIANTS = {
  plain: "size-9 text-muted-foreground hover:bg-accent hover:text-foreground",
  /** On top of a picture. */
  float: "size-10 bg-black/45 text-white backdrop-blur-md hover:bg-black/65",
  labelled: "h-11 gap-2 bg-secondary px-5 text-sm font-semibold hover:bg-accent",
};

export function BookmarkButton({ article, variant = "plain", className }: {
  article: ArticleCard;
  variant?: keyof typeof VARIANTS;
  className?: string;
}) {
  const saved = useIsSaved(article.id);
  const toggle = () => {
    if (saved) {
      removeFromLibrary("bookmarks", article.id);
      toast("Removed from saved stories");
    } else {
      addToLibrary("bookmarks", article);
      toast.success("Saved for later");
    }
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={variant === "labelled" ? undefined : `Save “${article.title}”`}
      className={cn("relative z-10 inline-flex shrink-0 items-center justify-center rounded-full transition active:scale-90", VARIANTS[variant], className)}
    >
      <Bookmark className={cn("size-4.5", saved && "fill-hay text-hay")} aria-hidden />
      {variant === "labelled" && (saved ? "Saved" : "Save")}
    </button>
  );
}
