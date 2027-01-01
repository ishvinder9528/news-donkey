import "server-only";
import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import type { NewsSnapshot, RefreshState } from "@/types/news";
import type { NewsStore } from "./types";

// Compare-and-delete, so a slow worker can never release a lock that has
// since expired and been taken by someone else.
const RELEASE_SCRIPT =
  'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end';

export function createRedisStore(url: string, token: string, prefix: string): NewsStore {
  const redis = new Redis({ url, token, retry: { retries: 2, backoff: (n) => 100 * 2 ** n } });
  const keys = { state: `${prefix}:state`, snapshot: `${prefix}:snapshot`, lock: `${prefix}:lock` };

  return {
    kind: "redis",
    readState: () => redis.get<RefreshState>(keys.state),
    async writeState(state) {
      await redis.set(keys.state, state);
    },
    readSnapshot: () => redis.get<NewsSnapshot>(keys.snapshot),
    async writeSnapshot(snapshot) {
      await redis.set(keys.snapshot, snapshot);
    },
    async acquireLock(ttlMs) {
      const token = randomUUID();
      const result = await redis.set(keys.lock, token, { nx: true, px: ttlMs });
      return result === "OK" ? token : null;
    },
    async releaseLock(token) {
      await redis.eval(RELEASE_SCRIPT, [keys.lock], [token]);
    },
  };
}
