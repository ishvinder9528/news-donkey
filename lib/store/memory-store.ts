import { randomUUID } from "node:crypto";
import type { NewsSnapshot, RefreshState } from "@/types/news";
import type { NewsStore } from "./types";

/** Per-process storage. Used by tests, and as a last resort on serverless without Redis. */
export function createMemoryStore(): NewsStore {
  let state: RefreshState | null = null;
  let snapshot: NewsSnapshot | null = null;
  let lock: { token: string; expires: number } | null = null;

  return {
    kind: "memory",
    readState: async () => state,
    writeState: async (next) => {
      state = next;
    },
    readSnapshot: async () => snapshot,
    writeSnapshot: async (next) => {
      snapshot = next;
    },
    acquireLock: async (ttlMs) => {
      if (lock && lock.expires > Date.now()) return null;
      lock = { token: randomUUID(), expires: Date.now() + ttlMs };
      return lock.token;
    },
    releaseLock: async (token) => {
      if (lock?.token === token) lock = null;
    },
  };
}
