import { useSyncExternalStore } from "react";
import type { ArticleCard } from "@/types/news";

export interface SavedArticle extends ArticleCard {
  /** ISO 8601: when it was saved or read. */
  at: string;
}

export type LibraryName = "bookmarks" | "history";

const LIMITS: Record<LibraryName, number> = { bookmarks: 200, history: 100 };
const EMPTY: SavedArticle[] = [];
const storageKey = (name: LibraryName) => `news-donkey:${name}`;

// Parsed lists are cached so every subscriber gets the same array until it changes.
const cached = new Map<LibraryName, SavedArticle[]>();
const listeners = new Set<() => void>();

function read(name: LibraryName): SavedArticle[] {
  const known = cached.get(name);
  if (known) return known;
  let list = EMPTY;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(name)) ?? "[]");
    if (Array.isArray(parsed)) list = parsed.filter((a) => a && typeof a.id === "string" && typeof a.title === "string");
  } catch {
    // Unreadable or blocked storage is treated as an empty list.
  }
  cached.set(name, list);
  return list;
}

function write(name: LibraryName, list: SavedArticle[]) {
  cached.set(name, list);
  try {
    localStorage.setItem(storageKey(name), JSON.stringify(list));
  } catch {
    // Private browsing or a full quota: the list still works until the tab closes.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key && !event.key.startsWith("news-donkey:")) return;
    cached.clear();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Puts an article at the front of the list, moving it there if it is already present. */
export function addToLibrary(name: LibraryName, article: ArticleCard) {
  const rest = read(name).filter((a) => a.id !== article.id);
  write(name, [{ ...article, at: new Date().toISOString() }, ...rest].slice(0, LIMITS[name]));
}

export function removeFromLibrary(name: LibraryName, id: string) {
  write(name, read(name).filter((a) => a.id !== id));
}

export const clearLibrary = (name: LibraryName) => write(name, EMPTY);

/** Null during server rendering and hydration, before the browser's list is known. */
export function useLibrary(name: LibraryName): SavedArticle[] | null {
  return useSyncExternalStore(subscribe, () => read(name), () => null);
}

/** Subscribes to one article only, so saving a story does not re-render every other card. */
export function useIsSaved(id: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => read("bookmarks").some((a) => a.id === id),
    () => false,
  );
}
