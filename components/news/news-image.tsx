"use client";

import Image from "next/image";
import { useState } from "react";
import { imageCandidates } from "@/config/image-hosts";
import { CATEGORY_META } from "@/config/categories";
import { hueStyle } from "@/lib/hue";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/news";
import { CategoryIcon } from "./category";

interface NewsImageProps {
  src: string | null;
  category: Category;
  sizes: string;
  /** Load at once instead of when scrolled near. For the main picture only. */
  eager?: boolean;
  className?: string;
}

/**
 * Fills its parent. Shows the section's colour while loading, and its icon if there is
 * no picture or none of its addresses work. Decorative: the headline carries the meaning.
 */
export function NewsImage({ src, category, sizes, eager, className }: NewsImageProps) {
  const [failures, setFailures] = useState(0);
  const candidate = src ? imageCandidates(src)[failures] : undefined;
  const hue = hueStyle(CATEGORY_META[category].hue);

  if (!candidate) {
    return (
      <span style={hue} className="hue absolute inset-0 overflow-hidden bg-tint text-tint-foreground">
        <CategoryIcon category={category} className="absolute -right-[6%] -bottom-[14%] h-[95%] w-auto opacity-20 [stroke-width:1.25]" />
      </span>
    );
  }
  return (
    <Image
      key={failures}
      src={candidate.src}
      alt=""
      fill
      sizes={sizes}
      unoptimized={!candidate.optimize}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      onError={() => setFailures((n) => n + 1)}
      style={hue}
      className={cn("hue bg-tint object-cover", className)}
    />
  );
}
