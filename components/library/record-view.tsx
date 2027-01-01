"use client";

import { useEffect } from "react";
import { addToLibrary } from "@/hooks/use-library";
import type { ArticleCard } from "@/types/news";

export function RecordView({ article }: { article: ArticleCard }) {
  useEffect(() => addToLibrary("history", article), [article]);
  return null;
}
