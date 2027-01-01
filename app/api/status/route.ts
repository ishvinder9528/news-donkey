import { rateLimit } from "@/lib/rate-limit";
import { getStatus } from "@/services/news";

/** GET /api/status  A health check for uptime monitors. */
export async function GET(request: Request) {
  const limited = rateLimit(request, "status", { limit: 30, windowMs: 60_000 });
  if (!limited.ok) return limited.response;
  return Response.json(await getStatus(), { headers: { "Cache-Control": "no-store" } });
}
