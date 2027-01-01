"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import { CategoryIcon } from "@/components/news/category";
import { CATEGORY_META } from "@/config/categories";
import { hueStyle } from "@/lib/hue";
import { CATEGORIES } from "@/types/news";
import { SearchBox } from "./search-box";

const OPEN_EVENT = "news-donkey:open-search";

/** Opens the one search dialog from anywhere, such as the phone tab bar. */
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

export function SearchTrigger() {
  return (
    <button type="button" onClick={openSearch} aria-label="Search" aria-keyshortcuts="Meta+K Control+K" className="flex h-11 items-center gap-2 rounded-full bg-secondary px-3.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground max-lg:hidden">
      <Search className="size-4.5" aria-hidden />
      <kbd className="font-sans text-xs font-medium">⌘K</kbd>
    </button>
  );
}

export function SearchDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  const close = () => setOpen(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-3 top-3 z-50 mx-auto max-h-[85dvh] max-w-2xl overflow-y-auto rounded-4xl bg-popover shadow-2xl outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 sm:top-[12vh]"
        >
          <Dialog.Title className="sr-only">Search the news</Dialog.Title>
          <SearchBox inline autoFocus onNavigate={close}>
            <div className="p-5">
              <h3 className="text-sm text-muted-foreground">Browse sections</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <li key={c}>
                    <Link href={`/category/${c}`} onClick={close} style={hueStyle(CATEGORY_META[c].hue)} className="hue flex items-center gap-2 rounded-full bg-tint px-4 py-2.5 text-sm font-semibold text-tint-foreground">
                      <CategoryIcon category={c} className="size-4" />
                      {CATEGORY_META[c].label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </SearchBox>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
