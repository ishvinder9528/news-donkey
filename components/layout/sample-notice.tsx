import { Info } from "lucide-react";
import { getNews } from "@/services/news";

export async function SampleNotice() {
  const { isSample } = await getNews();
  if (!isSample) return null;
  return (
    <div className="page-width pt-3">
      <p role="status" className="flex items-center justify-center gap-2 rounded-3xl bg-hay px-5 py-3 text-sm font-medium text-hay-foreground">
        <Info className="size-4 shrink-0" aria-hidden />
        These are sample stories, not real news. Live headlines will appear once the news source responds.
      </p>
    </div>
  );
}
