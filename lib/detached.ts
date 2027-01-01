import { AsyncLocalStorage } from "node:async_hooks";

type Runner = <T>(fn: () => T) => T;
const globalRunner = globalThis as typeof globalThis & { __runDetached?: Runner };

/** Called once at server start, when no request is being handled. */
export function captureDetachedContext() {
  globalRunner.__runDetached = AsyncLocalStorage.snapshot() as Runner;
}

/**
 * Runs work outside the current request. Next.js ties `fetch` to the page being
 * rendered and can suspend it forever if that render is abandoned. A refresh is
 * shared by all visitors, so it must not depend on any one of them.
 */
export const runDetached: Runner = (fn) => (globalRunner.__runDetached ? globalRunner.__runDetached(fn) : fn());
