import "server-only";

interface Window {
  count: number;
  resetAt: number;
}
const windows = new Map<string, Window>();

function clientKey(request: Request): string {
  return (
    request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"
  );
}

/**
 * Fixed-window limit per address, held in this process. It costs no storage
 * commands. Limits are per server instance; the quota itself is protected by the
 * refresh service, not by this.
 */
export function rateLimit(
  request: Request,
  name: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): { ok: true } | { ok: false; retryAfter: number; response: Response } {
  const now = Date.now();
  if (windows.size > 5_000) {
    for (const [key, w] of windows) if (w.resetAt <= now) windows.delete(key);
    if (windows.size > 20_000) windows.clear();
  }
  const key = `${name}:${clientKey(request)}`;
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  current.count += 1;
  if (current.count <= limit) return { ok: true };
  const retryAfter = Math.ceil((current.resetAt - now) / 1000);
  return {
    ok: false,
    retryAfter,
    response: Response.json(
      { error: "Too many requests", retryAfter },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    ),
  };
}
