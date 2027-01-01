import type { RawArticle } from "@/lib/normalize";
import type { Category, ProviderName } from "@/types/news";

export interface NewsProvider {
  readonly name: ProviderName;
  /** External requests allowed per UTC day, or null when there is no quota. */
  readonly dailyLimit: number | null;
  /** Categories fetched at the same time. */
  readonly concurrency: number;
  /** Pause between requests, for APIs that limit requests per second. */
  readonly spacingMs: number;
  fetchCategory(category: Category, signal: AbortSignal): Promise<RawArticle[]>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    /** True when trying other categories now would fail the same way (bad key, quota used up). */
    readonly fatal = false,
    readonly retryAfterMs: number | null = null,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
