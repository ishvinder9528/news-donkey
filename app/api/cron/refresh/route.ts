import { createHash, timingSafeEqual } from "node:crypto";
import { refreshNews } from "@/services/news";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** GET /api/cron/refresh, called hourly. Requires "Authorization: Bearer <CRON_SECRET>". */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret) return Response.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  if (!timingSafeEqual(digest(header), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await refreshNews("cron");
    // A failed fetch returns an error status so that it shows up in the scheduler's history.
    return Response.json(result, { status: result.status === "failed" ? 502 : 200 });
  } catch (error) {
    console.error("[news] scheduled refresh failed", error);
    return Response.json({ error: "Refresh failed" }, { status: 500 });
  }
}
