import type { NextRequest } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { getNews } from "@/services/news";
import { suggest } from "@/services/queries";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, "suggest", { limit: 120, windowMs: 60_000 });
  if (!limited.ok) return limited.response;
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  const { articles } = await getNews();
  return Response.json(suggest(articles, q), {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300" },
  });
}
