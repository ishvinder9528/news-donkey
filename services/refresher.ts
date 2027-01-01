import { mergeArticles, normalizeArticle } from "@/lib/normalize";
import { ProviderError, type NewsProvider } from "@/lib/providers/types";
import type { NewsStore } from "@/lib/store/types";
import { CATEGORIES, type Article, type Category, type RefreshState } from "@/types/news";

export type RefreshTrigger = "cron" | "visit" | "manual";

export type RefreshResult =
  | { status: "refreshed"; lastSuccessAt: string; fetched: number; total: number; failed: Category[] }
  | { status: "fresh" | "waiting" | "locked" | "over-budget"; lastSuccessAt: string | null }
  | { status: "failed"; lastSuccessAt: string | null; error: string; nextAttemptAt: string | null };

export interface RefresherOptions {
  store: NewsStore;
  provider: NewsProvider;
  config: {
    refreshIntervalMs: number;
    retryIntervalMs: number;
    cronToleranceMs: number;
    refreshDeadlineMs: number;
    lockTtlMs: number;
    retentionMs: number;
    maxPerCategory: number;
  };
  now?: () => Date;
}

const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function emptyState(provider: RefreshState["provider"]): RefreshState {
  return {
    provider,
    lastSuccessAt: null,
    lastAttemptAt: null,
    nextAttemptAt: null,
    consecutiveFailures: 0,
    lastError: null,
    budget: { day: "", used: 0 },
    categoryFetchedAt: {},
  };
}

export function isStale(state: RefreshState | null, intervalMs: number, nowMs: number): boolean {
  return !state?.lastSuccessAt || nowMs - Date.parse(state.lastSuccessAt) >= intervalMs;
}

/**
 * The only code path that contacts the external API. It makes a request only when
 * the stored news is old enough, no failure back-off is active, today's quota has
 * room and no other worker holds the lock.
 */
export function createRefresher({ store, provider, config, now = () => new Date() }: RefresherOptions) {
  let inFlight: Promise<RefreshResult> | null = null;

  /** Null when a fetch is due, otherwise the reason it is not. */
  function notDue(state: RefreshState | null, trigger: RefreshTrigger): "fresh" | "waiting" | null {
    // After switching provider, fetch once straight away.
    if (!state || state.provider !== provider.name) return null;
    const nowMs = now().getTime();
    if (state.nextAttemptAt && nowMs < Date.parse(state.nextAttemptAt)) return "waiting";
    const interval = config.refreshIntervalMs - (trigger === "cron" ? config.cronToleranceMs : 0);
    return isStale(state, interval, nowMs) ? null : "fresh";
  }

  /** Spreads the daily quota over the day; the categories waiting longest go first. */
  function planCategories(state: RefreshState): Category[] {
    const oldestFirst = [...CATEGORIES].sort((a, b) =>
      (state.categoryFetchedAt[a] ?? "").localeCompare(state.categoryFetchedAt[b] ?? ""),
    );
    if (provider.dailyLimit === null) return oldestFirst;
    const refreshesPerDay = Math.ceil(DAY / config.refreshIntervalMs);
    const perRefresh = Math.max(1, Math.floor(provider.dailyLimit / refreshesPerDay));
    const remaining = provider.dailyLimit - state.budget.used;
    return oldestFirst.slice(0, Math.max(0, Math.min(perRefresh, remaining)));
  }

  async function fetchAll(categories: Category[]) {
    const signal = AbortSignal.timeout(config.refreshDeadlineMs);
    const fetchedAt = now();
    const articles: Article[] = [];
    const succeeded: Category[] = [];
    const errors: ProviderError[] = [];
    const queue = [...categories];
    let used = 0;
    // Enforced here as well as through the signal, so a provider that never settles cannot block later refreshes.
    const expired = new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(new ProviderError("The refresh took too long", true)), { once: true });
    });
    expired.catch(() => {});

    async function worker() {
      for (let category = queue.shift(); category; category = queue.shift()) {
        if (used > 0 && provider.spacingMs) await sleep(provider.spacingMs);
        used += 1;
        try {
          const raw = await Promise.race([provider.fetchCategory(category, signal), expired]);
          const current = category;
          articles.push(...raw.flatMap((item) => normalizeArticle(item, current, fetchedAt) ?? []));
          succeeded.push(category);
        } catch (error) {
          const wrapped =
            error instanceof ProviderError ? error : new ProviderError(`${category}: ${(error as Error).message}`);
          errors.push(wrapped);
          if (wrapped.fatal || signal.aborted) queue.length = 0;
        }
      }
    }

    await Promise.all(Array.from({ length: provider.concurrency }, worker));
    return { articles, succeeded, errors, used };
  }

  async function runLocked(trigger: RefreshTrigger): Promise<RefreshResult> {
    // Another worker may have finished between our first check and taking the lock.
    const stored = await store.readState();
    const reason = notDue(stored, trigger);
    const lastSuccessAt = stored?.lastSuccessAt ?? null;
    if (reason) return { status: reason, lastSuccessAt };

    const startedAt = now();
    const today = startedAt.toISOString().slice(0, 10);
    const state: RefreshState = {
      ...(stored ?? emptyState(provider.name)),
      provider: provider.name,
      lastAttemptAt: startedAt.toISOString(),
    };
    if (stored?.provider !== provider.name || state.budget.day !== today) state.budget = { day: today, used: 0 };

    const categories = planCategories(state);
    if (categories.length === 0) {
      const midnight = Date.parse(`${today}T00:00:00Z`) + DAY;
      await store.writeState({ ...state, nextAttemptAt: iso(midnight), lastError: "Daily request budget used up" });
      return { status: "over-budget", lastSuccessAt };
    }

    // Count the requests and reserve a pause before fetching. If this process dies or
    // storage rejects the result, the next visitor does not immediately fetch again.
    const usedBefore = state.budget.used;
    await store.writeState({
      ...state,
      budget: { day: today, used: usedBefore + categories.length },
      nextAttemptAt: iso(startedAt.getTime() + config.retryIntervalMs),
    });

    const result = await fetchAll(categories);
    state.budget = { day: today, used: usedBefore + result.used };

    if (result.articles.length === 0) {
      const failures = state.consecutiveFailures + 1;
      const backoff = Math.min(config.retryIntervalMs * 2 ** (failures - 1), config.refreshIntervalMs);
      const retryAfter = Math.max(0, ...result.errors.map((e) => e.retryAfterMs ?? 0));
      const nextAttemptAt = iso(now().getTime() + Math.max(backoff, retryAfter));
      const error = result.errors[0]?.message ?? "The news source returned no usable stories";
      // The stored news is left alone: visitors keep seeing the last good copy.
      await store.writeState({ ...state, consecutiveFailures: failures, lastError: error, nextAttemptAt });
      return { status: "failed", lastSuccessAt, error, nextAttemptAt };
    }

    const finishedAt = now().toISOString();
    const previous = await store.readSnapshot();
    const articles = mergeArticles(previous?.articles ?? [], result.articles, { ...config, now: now() });
    // Articles first, state second: readers only look for a new snapshot once the state changes.
    await store.writeSnapshot({ version: finishedAt, provider: provider.name, articles });
    await store.writeState({
      ...state,
      lastSuccessAt: finishedAt,
      nextAttemptAt: null,
      consecutiveFailures: 0,
      lastError: result.errors[0]?.message ?? null,
      categoryFetchedAt: {
        ...state.categoryFetchedAt,
        ...Object.fromEntries(result.succeeded.map((c) => [c, finishedAt])),
      },
    });
    return {
      status: "refreshed",
      lastSuccessAt: finishedAt,
      fetched: result.articles.length,
      total: articles.length,
      failed: categories.filter((c) => !result.succeeded.includes(c)),
    };
  }

  async function run(trigger: RefreshTrigger): Promise<RefreshResult> {
    const state = await store.readState();
    const reason = notDue(state, trigger);
    if (reason) return { status: reason, lastSuccessAt: state?.lastSuccessAt ?? null };

    const token = await store.acquireLock(config.lockTtlMs);
    if (!token) return { status: "locked", lastSuccessAt: state?.lastSuccessAt ?? null };
    try {
      const result = await runLocked(trigger);
      console.info(JSON.stringify({ event: "news.refresh", trigger, provider: provider.name, ...result }));
      return result;
    } finally {
      await store.releaseLock(token).catch((error) => console.error("[news] could not release lock", error));
    }
  }

  return {
    /** Calls made while a refresh is running in this process share its result. */
    refresh(trigger: RefreshTrigger): Promise<RefreshResult> {
      inFlight ??= run(trigger).finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
}
