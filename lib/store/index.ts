import "server-only";
import path from "node:path";
import { createFileStore } from "./file-store";
import { createMemoryStore } from "./memory-store";
import { createRedisStore } from "./redis-store";
import type { NewsStore } from "./types";

function createStore(): NewsStore {
  // SITE_ID is one of the few variables Netlify provides while the site is running.
  const onNetlify = Boolean(process.env.SITE_ID);
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  // Preview deployments must not overwrite production news, so each environment has its own keys.
  const prefix = process.env.NEWS_STORE_PREFIX || `newsdonkey:${process.env.VERCEL_ENV || (onNetlify ? "netlify" : "local")}`;
  if (url && token) return createRedisStore(url, token, prefix);

  // Serverless hosts have no lasting disk to write to.
  if (process.env.VERCEL || onNetlify) {
    console.error(
      "[news] No KV_REST_API_URL / KV_REST_API_TOKEN. News is kept in memory, so every server " +
        "instance fetches separately and the daily quota is not shared. Connect Upstash Redis.",
    );
    return createMemoryStore();
  }
  return createFileStore(path.join(/* turbopackIgnore: true */ process.cwd(), ".cache", "news"));
}

// Survives hot reloads in development.
const globalStore = globalThis as typeof globalThis & { __newsStore?: NewsStore };
export const store: NewsStore = (globalStore.__newsStore ??= createStore());
