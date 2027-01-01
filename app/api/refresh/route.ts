import { rateLimit } from "@/lib/rate-limit";
import { nextRefreshAt, refreshNews } from "@/services/news";

/**
 * POST /api/refresh, used by the refresh button. This cannot be used to spend the
 * quota: it follows the same one-hour rule as everything else, so pressing it
 * early only re-reads the stored news.
 */
export async function POST(request: Request) {
  const limited = rateLimit(request, "refresh", { limit: 2, windowMs: 60_000 });
  if (!limited.ok) return limited.response;
  try {
    const result = await refreshNews("manual");
    return Response.json({
      status: result.status,
      lastSuccessAt: result.lastSuccessAt,
      nextRefreshAt: nextRefreshAt(result),
    });
  } catch (error) {
    console.error("[news] manual refresh failed", error);
    return Response.json({ error: "Refresh failed" }, { status: 503 });
  }
}
