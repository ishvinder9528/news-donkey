import type { NewsSnapshot, RefreshState } from "@/types/news";

/** JSON storage used by the refresh service. Implementations must be safe to call concurrently. */
export interface NewsStore {
  readonly kind: "redis" | "file" | "memory";
  readState(): Promise<RefreshState | null>;
  writeState(state: RefreshState): Promise<void>;
  readSnapshot(): Promise<NewsSnapshot | null>;
  writeSnapshot(snapshot: NewsSnapshot): Promise<void>;
  /** Returns a token when the lock was taken, or null when someone else holds it. */
  acquireLock(ttlMs: number): Promise<string | null>;
  /** Releases the lock only if the token still owns it. */
  releaseLock(token: string): Promise<void>;
}
