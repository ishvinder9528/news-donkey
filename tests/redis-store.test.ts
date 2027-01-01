import { afterEach, expect, it, vi } from "vitest";
import { createRedisStore } from "@/lib/store/redis-store";
import { emptyState } from "@/services/refresher";

/** A small stand-in for Upstash's REST API, supporting only the commands the store uses. */
function fakeUpstash() {
  const data = new Map<string, string>();
  const run = (command: unknown[]) => {
    const [name, ...args] = command.map(String);
    switch (name.toLowerCase()) {
      case "get":
        return data.get(args[0]) ?? null;
      case "set":
        if (args.some((a) => a.toLowerCase() === "nx") && data.has(args[0])) return null;
        data.set(args[0], args[1]);
        return "OK";
      case "eval": {
        const [, , key, token] = args;
        return data.get(key) === token && data.delete(key) ? 1 : 0;
      }
      default:
        throw new Error(`Unexpected command ${name}`);
    }
  };
  return vi.fn(async (url: string | URL, init: RequestInit) => {
    // Like the real service, replies are base64 only when the client asks for it.
    const base64 = new Headers(init.headers).get("upstash-encoding") === "base64";
    const encode = (v: unknown) =>
      base64 && typeof v === "string" && v !== "OK" ? Buffer.from(v).toString("base64") : v;
    const body = JSON.parse(String(init.body));
    return String(url).endsWith("/pipeline")
      ? Response.json(body.map((c: unknown[]) => ({ result: encode(run(c)) })))
      : Response.json({ result: encode(run(body)) });
  });
}

afterEach(() => vi.unstubAllGlobals());

it("stores JSON and gives the lock to one owner", async () => {
  vi.stubGlobal("fetch", fakeUpstash());
  const store = createRedisStore("https://redis.example.com", "token", "test");

  expect(await store.readState()).toBeNull();
  const state = { ...emptyState("rss"), lastSuccessAt: "2027-01-01T00:00:00.000Z" };
  await store.writeState(state);
  expect(await store.readState()).toEqual(state);

  const snapshot = { version: "v1", provider: "rss" as const, articles: [] };
  await store.writeSnapshot(snapshot);
  expect(await store.readSnapshot()).toEqual(snapshot);

  const token = await store.acquireLock(1000);
  expect(token).toBeTruthy();
  expect(await store.acquireLock(1000)).toBeNull();
  await store.releaseLock("not-the-owner");
  expect(await store.acquireLock(1000)).toBeNull();
  await store.releaseLock(token!);
  expect(await store.acquireLock(1000)).toBeTruthy();
});
