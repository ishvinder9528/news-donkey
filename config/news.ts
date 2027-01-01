import "server-only";
import type { ProviderName } from "@/types/news";

function minutes(name: string, fallback: number, min: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= min ? value : fallback;
}

function resolveProvider(): ProviderName {
  const requested = process.env.NEWS_PROVIDER?.trim().toLowerCase();
  const hasKey = Boolean(process.env.NEWS_API_KEY);
  if (requested === "rss" || requested === "sample") return requested;
  if (requested === "newsdata" || requested === "gnews") {
    if (hasKey) return requested;
    console.warn(`[news] NEWS_PROVIDER=${requested} needs NEWS_API_KEY. Using publisher RSS feeds instead.`);
    return "rss";
  }
  return hasKey ? "newsdata" : "rss";
}

const MINUTE = 60_000;

export const newsConfig = {
  provider: resolveProvider(),
  apiKey: process.env.NEWS_API_KEY ?? "",
  baseUrl: process.env.NEWS_API_BASE_URL?.replace(/\/$/, "") || null,
  language: process.env.NEWS_LANGUAGE || "en",

  /** Minimum time between successful external fetches. */
  refreshIntervalMs: minutes("NEWS_REFRESH_INTERVAL_MINUTES", 60, 15) * MINUTE,
  /** First wait after a failed fetch. Doubles on each failure, up to the refresh interval. */
  retryIntervalMs: minutes("NEWS_RETRY_INTERVAL_MINUTES", 5, 1) * MINUTE,
  /**
   * Vercel may run an hourly job up to 15 minutes early or late. Without this
   * allowance, a job arriving at minute 59 would skip and leave news two hours old.
   */
  cronToleranceMs: 15 * MINUTE,

  requestTimeoutMs: 10_000,
  /** The whole refresh is abandoned after this. Must be shorter than the lock. */
  refreshDeadlineMs: 90_000,
  lockTtlMs: 120_000,
  /** How long a server instance trusts its in-memory copy before re-reading the state. */
  memoryTtlMs: 30_000,
  /** How long the very first visitor waits when nothing is stored yet. */
  coldStartWaitMs: 10_000,

  retentionMs: 7 * 24 * 60 * MINUTE,
  maxPerCategory: 60,
};

export type NewsConfig = typeof newsConfig;
