import { ProviderError } from "./types";

const HOUR = 3_600_000;

function retryAfterMs(response: Response): number | null {
  const header = response.headers.get("retry-after");
  if (!header) return null;
  const seconds = Number(header);
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/** One external request with a timeout. HTTP failures become ProviderError. */
export async function request(
  label: string,
  url: string | URL,
  options: { headers?: Record<string, string>; timeoutMs: number; signal: AbortSignal },
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "User-Agent": "NewsDonkey/1.0", ...options.headers },
      cache: "no-store",
      signal: AbortSignal.any([options.signal, AbortSignal.timeout(options.timeoutMs)]),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new ProviderError(`${label}: ${timedOut ? "timed out" : "network error"}`);
  }
  if (response.ok) return response;

  await response.body?.cancel();
  const { status } = response;
  if (status === 429) {
    throw new ProviderError(`${label}: rate limited (429)`, true, retryAfterMs(response) ?? HOUR);
  }
  if (status === 401 || status === 403) {
    throw new ProviderError(`${label}: key rejected or quota used up (${status})`, true, HOUR);
  }
  throw new ProviderError(`${label}: HTTP ${status}`);
}
