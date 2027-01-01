import type { NextRequest } from "next/server";
import { isCategory } from "@/config/categories";
import { rateLimit } from "@/lib/rate-limit";
import { getNews } from "@/services/news";
import { queryArticles } from "@/services/queries";

/** GET /api/news?category=&source=&q=&page=&limit=  Reads stored news only. */
export async function GET(request: NextRequest) {
  const limited = rateLimit(request, "news", { limit: 120, windowMs: 60_000 });
  if (!limited.ok) return limited.response;

  const params = request.nextUrl.searchParams;
  const category = params.get("category");
  if (category && !isCategory(category)) {
    return Response.json({ error: "Unknown category" }, { status: 400 });
  }
  const page = Number(params.get("page") ?? 1);
  const limit = Number(params.get("limit") ?? 18);
  if (!Number.isInteger(page) || page < 1 || page > 1000 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return Response.json({ error: "page must be 1 or more, and limit between 1 and 50" }, { status: 400 });
  }

  const { articles } = await getNews();
  const result = queryArticles(articles, {
    category: isCategory(category) ? category : undefined,
    source: params.get("source")?.slice(0, 100) || undefined,
    q: params.get("q")?.slice(0, 100) || undefined,
    page,
    limit,
  });
  return Response.json(result, {
    headers: { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300" },
  });
}
