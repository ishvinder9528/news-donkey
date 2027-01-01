import "server-only";
import { cache } from "react";
import { after, connection } from "next/server";
import { newsConfig } from "@/config/news";
import sampleArticles from "@/data/sample-news.json";
import { runDetached } from "@/lib/detached";
import { createProvider } from "@/lib/providers";
import { store } from "@/lib/store";
import type { Article, NewsSnapshot, ProviderName, RefreshState } from "@/types/news";
import { createRefresher, isStale, type RefreshResult, type RefreshTrigger } from "./refresher";

export interface News {
  articles: Article[];
  provider: ProviderName;
  lastUpdated: string | null;
  /** True when placeholder stories are shown because no real news has been stored yet. */
  isSample: boolean;
}

interface Memory {
  state: RefreshState | null;
  snapshot: NewsSnapshot | null;
  checkedAt: number;
  loading: Promise<void> | null;
  refresher: ReturnType<typeof createRefresher>;
}

// One per server process. Most page views are answered from here without touching storage.
const globalMemory = globalThis as typeof globalThis & { __newsMemory?: Memory };
const memory: Memory = (globalMemory.__newsMemory ??= {
  state: null,
  snapshot: null,
  checkedAt: 0,
  loading: null,
  refresher: createRefresher({ store, provider: createProvider(newsConfig), config: newsConfig }),
});

const SAMPLE: News = {
  articles: sampleArticles as Article[],
  provider: "sample",
  lastUpdated: null,
  isSample: true,
};

/** Reads the small state document, and the large article document only if it has changed. */
function load(force = false): Promise<void> {
  if (!force && Date.now() - memory.checkedAt < newsConfig.memoryTtlMs) return Promise.resolve();
  memory.loading ??= (async () => {
    try {
      const state = await store.readState();
      if (state?.lastSuccessAt && state.lastSuccessAt !== memory.snapshot?.version) {
        memory.snapshot = (await store.readSnapshot()) ?? memory.snapshot;
      }
      memory.state = state;
    } catch (error) {
      // Storage is unreachable: keep serving whatever this process already has.
      console.error("[news] could not read storage", error);
    } finally {
      memory.checkedAt = Date.now();
      memory.loading = null;
    }
  })();
  return memory.loading;
}

export async function refreshNews(trigger: RefreshTrigger): Promise<RefreshResult> {
  if (newsConfig.provider === "sample") return { status: "fresh", lastSuccessAt: null };
  const result = await runDetached(() => memory.refresher.refresh(trigger));
  // Pick up the new stories, or the pause that follows a failure, without waiting for the next check.
  if (result.status !== "fresh") await load(true);
  return result;
}

const refreshQuietly = (trigger: RefreshTrigger): Promise<RefreshResult | void> =>
  refreshNews(trigger).catch((error) => console.error("[news] refresh failed", error));

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Nothing is stored yet: fetch, or wait for the worker that is already fetching. */
async function waitForFirstNews() {
  const deadline = Date.now() + newsConfig.coldStartWaitMs;
  const pending = refreshQuietly("visit");
  after(() => pending);
  const result = await Promise.race([pending, sleep(newsConfig.coldStartWaitMs)]);
  if (!result || (result.status !== "locked" && result.status !== "waiting")) return;
  while (!memory.snapshot && Date.now() < deadline) {
    await sleep(500);
    await load(true);
    if (memory.state?.consecutiveFailures) return;
  }
}

/**
 * The stored news. Never waits for the external API, except for the very first
 * visitor to a deployment with nothing stored. Stale news is returned at once and
 * a refresh is started after the response has been sent.
 */
export const getNews = cache(async (): Promise<News> => {
  await connection();
  if (newsConfig.provider === "sample") return SAMPLE;
  await load();

  const { state } = memory;
  const paused = Boolean(state?.nextAttemptAt && Date.now() < Date.parse(state.nextAttemptAt));
  const failing = paused && (state?.consecutiveFailures ?? 0) > 0;
  if (!memory.snapshot && !failing) {
    await waitForFirstNews();
  } else if (!paused && isStale(state, newsConfig.refreshIntervalMs, Date.now())) {
    after(() => refreshQuietly("visit"));
  }

  const { snapshot } = memory;
  if (!snapshot) return SAMPLE;
  return {
    articles: snapshot.articles,
    provider: snapshot.provider,
    lastUpdated: snapshot.version,
    isSample: false,
  };
});

export async function getStatus() {
  const news = await getNews();
  const { state } = memory;
  return {
    provider: newsConfig.provider,
    storage: store.kind,
    articles: news.isSample ? 0 : news.articles.length,
    lastUpdated: news.lastUpdated,
    stale: isStale(state, newsConfig.refreshIntervalMs, Date.now()),
    consecutiveFailures: state?.consecutiveFailures ?? 0,
  };
}

/** When the next external fetch may happen, for the message on the refresh button. */
export function nextRefreshAt(result: RefreshResult): string | null {
  if (result.status === "failed") return result.nextAttemptAt;
  if (result.status === "waiting" || result.status === "over-budget") return memory.state?.nextAttemptAt ?? null;
  if (!result.lastSuccessAt) return null;
  return new Date(Date.parse(result.lastSuccessAt) + newsConfig.refreshIntervalMs).toISOString();
}
