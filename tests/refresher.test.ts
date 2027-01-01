import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryStore } from "@/lib/store/memory-store";
import { ProviderError, type NewsProvider } from "@/lib/providers/types";
import { createRefresher } from "@/services/refresher";
import type { Category } from "@/types/news";

const MINUTE = 60_000;
const config = {
  refreshIntervalMs: 60 * MINUTE,
  retryIntervalMs: 5 * MINUTE,
  cronToleranceMs: 15 * MINUTE,
  refreshDeadlineMs: 5_000,
  lockTtlMs: 10_000,
  retentionMs: 7 * 24 * 60 * MINUTE,
  maxPerCategory: 60,
};

let clock: number;
const now = () => new Date(clock);

function fakeProvider(overrides: Partial<NewsProvider> = {}) {
  const fetchCategory = vi.fn(async (category: Category) => [
    { title: `Story about ${category} ${clock}`, url: `https://example.com/${category}/${clock}`, source: "Example", publishedAt: now().toISOString() },
  ]);
  return { name: "newsdata", dailyLimit: null, concurrency: 2, spacingMs: 0, fetchCategory, ...overrides } as NewsProvider & {
    fetchCategory: typeof fetchCategory;
  };
}

beforeEach(() => {
  clock = Date.parse("2027-01-01T00:00:00Z");
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("refresher", () => {
  it("fetches once, then makes no request until an hour has passed", async () => {
    const provider = fakeProvider();
    const { refresh } = createRefresher({ store: createMemoryStore(), provider, config, now });
    expect((await refresh("visit")).status).toBe("refreshed");
    expect(provider.fetchCategory).toHaveBeenCalledTimes(8);

    clock += 59 * MINUTE;
    expect((await refresh("visit")).status).toBe("fresh");
    expect((await refresh("manual")).status).toBe("fresh");
    expect(provider.fetchCategory).toHaveBeenCalledTimes(8);

    clock += MINUTE;
    expect((await refresh("visit")).status).toBe("refreshed");
    expect(provider.fetchCategory).toHaveBeenCalledTimes(16);
  });

  it("lets a scheduled run that arrives slightly early go ahead, but not a repeat run", async () => {
    const provider = fakeProvider();
    const { refresh } = createRefresher({ store: createMemoryStore(), provider, config, now });
    await refresh("cron");
    clock += 30 * MINUTE;
    expect((await refresh("cron")).status).toBe("fresh");
    clock += 16 * MINUTE;
    expect((await refresh("cron")).status).toBe("refreshed");
  });

  it("makes one fetch when many requests arrive together, in one process or several", async () => {
    const provider = fakeProvider();
    const store = createMemoryStore();
    const a = createRefresher({ store, provider, config, now });
    const b = createRefresher({ store, provider, config, now });
    const results = await Promise.all([a, a, a, b, b, b].map((r) => r.refresh("visit")));
    expect(provider.fetchCategory).toHaveBeenCalledTimes(8);
    expect(results.map((r) => r.status).sort()).toEqual(["locked", "locked", "locked", "refreshed", "refreshed", "refreshed"]);
  });

  it("keeps the stored news and backs off when the source fails", async () => {
    const store = createMemoryStore();
    const provider = fakeProvider();
    const { refresh } = createRefresher({ store, provider, config, now });
    await refresh("visit");
    const before = await store.readSnapshot();

    provider.fetchCategory.mockRejectedValue(new ProviderError("network error"));
    clock += 61 * MINUTE;
    expect((await refresh("visit")).status).toBe("failed");
    expect(await store.readSnapshot()).toEqual(before);

    const calls = provider.fetchCategory.mock.calls.length;
    clock += 4 * MINUTE;
    expect((await refresh("visit")).status).toBe("waiting");
    expect(provider.fetchCategory).toHaveBeenCalledTimes(calls);

    clock += 2 * MINUTE;
    await refresh("visit");
    const state = await store.readState();
    expect(state?.consecutiveFailures).toBe(2);
    expect(Date.parse(state!.nextAttemptAt!) - clock).toBe(10 * MINUTE);
  });

  it("stops at the first rate-limit response and honours its wait time", async () => {
    const fetchCategory = vi.fn().mockRejectedValue(new ProviderError("429", true, 30 * MINUTE));
    const store = createMemoryStore();
    const { refresh } = createRefresher({ store, provider: fakeProvider({ fetchCategory, concurrency: 1 }), config, now });
    await refresh("visit");
    expect(fetchCategory).toHaveBeenCalledTimes(1);
    expect(Date.parse((await store.readState())!.nextAttemptAt!) - clock).toBe(30 * MINUTE);
  });

  it("stores what succeeded when only some categories fail", async () => {
    const provider = fakeProvider();
    provider.fetchCategory.mockRejectedValueOnce(new ProviderError("timed out"));
    const result = await createRefresher({ store: createMemoryStore(), provider, config, now }).refresh("visit");
    expect(result).toMatchObject({ status: "refreshed", total: 7, failed: ["general"] });
  });

  it("rotates categories and never exceeds the daily quota", async () => {
    const provider = fakeProvider({ dailyLimit: 100 });
    const store = createMemoryStore();
    const { refresh } = createRefresher({ store, provider, config, now });
    await refresh("cron");
    clock += 60 * MINUTE;
    await refresh("cron");
    expect(new Set(provider.fetchCategory.mock.calls.map(([c]) => c)).size).toBe(8);

    // A schedule firing every 45 minutes would want 128 requests a day.
    for (clock += 45 * MINUTE; clock < Date.parse("2027-01-02T00:00:00Z"); clock += 45 * MINUTE) await refresh("cron");
    expect(provider.fetchCategory.mock.calls.length).toBeLessThanOrEqual(100);

    clock = Date.parse("2027-01-02T01:00:00Z");
    expect((await refresh("cron")).status).toBe("refreshed");
  });

  it("does not fetch again straight away when storage rejects the result", async () => {
    const provider = fakeProvider();
    const store = createMemoryStore();
    store.writeSnapshot = () => Promise.reject(new Error("storage full"));
    const { refresh } = createRefresher({ store, provider, config, now });
    await expect(refresh("visit")).rejects.toThrow("storage full");
    expect((await refresh("visit")).status).toBe("waiting");
    expect(provider.fetchCategory).toHaveBeenCalledTimes(8);
  });

  it("gives up on a request that never settles, and can refresh again later", async () => {
    const provider = fakeProvider();
    provider.fetchCategory.mockImplementation(() => new Promise(() => {}));
    const { refresh } = createRefresher({
      store: createMemoryStore(),
      provider,
      config: { ...config, refreshDeadlineMs: 50 },
      now,
    });
    expect(await refresh("visit")).toMatchObject({ status: "failed", error: "The refresh took too long" });

    provider.fetchCategory.mockImplementation(async () => [{ title: "Back again", url: "https://example.com/1", source: "Example", publishedAt: now().toISOString() }]);
    clock += 6 * MINUTE;
    expect((await refresh("visit")).status).toBe("refreshed");
  });
});
