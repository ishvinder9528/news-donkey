import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { NewsStore } from "./types";

/** JSON files on disk, for local development and single-server hosting. Not for serverless. */
export function createFileStore(dir: string): NewsStore {
  const file = (name: string) => path.join(/* turbopackIgnore: true */ dir, name);
  const lockFile = file("refresh.lock");

  async function readJson<T>(name: string): Promise<T | null> {
    try {
      return JSON.parse(await readFile(file(name), "utf8")) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      if (error instanceof SyntaxError) return null;
      throw error;
    }
  }

  // Write then rename, so a reader never sees a half-written file.
  async function writeJson(name: string, value: unknown) {
    await mkdir(dir, { recursive: true });
    const temp = file(`${name}.${randomUUID()}.tmp`);
    await writeFile(temp, JSON.stringify(value, null, 2));
    await rename(temp, file(name));
  }

  async function tryCreateLock(token: string): Promise<boolean> {
    try {
      await writeFile(lockFile, token, { flag: "wx" });
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw error;
    }
  }

  return {
    kind: "file",
    readState: () => readJson("state.json"),
    writeState: (state) => writeJson("state.json", state),
    readSnapshot: () => readJson("news.json"),
    writeSnapshot: (snapshot) => writeJson("news.json", snapshot),
    async acquireLock(ttlMs) {
      await mkdir(dir, { recursive: true });
      const token = randomUUID();
      if (await tryCreateLock(token)) return token;
      // A crashed process can leave its lock behind; clear it once it has expired.
      const info = await stat(lockFile).catch(() => null);
      if (info && Date.now() - info.mtimeMs < ttlMs) return null;
      await rm(lockFile, { force: true });
      return (await tryCreateLock(token)) ? token : null;
    },
    async releaseLock(token) {
      const owner = await readFile(lockFile, "utf8").catch(() => null);
      if (owner === token) await rm(lockFile, { force: true });
    },
  };
}
