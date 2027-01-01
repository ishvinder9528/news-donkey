"use client";

import { Hash, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { SourceAvatar } from "@/components/news/source-avatar";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { articlePath } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Suggestions } from "@/types/news";

interface Option {
  href: string;
  label: string;
  detail: string;
}

const searchPath = (q: string) => `/search?q=${encodeURIComponent(q)}`;

/** Search field with suggestions, following the ARIA combobox pattern. */
export function SearchBox({ defaultValue = "", autoFocus, inline, onNavigate, children }: {
  defaultValue?: string;
  autoFocus?: boolean;
  /** Suggestions push content down instead of floating over it. For the search dialog. */
  inline?: boolean;
  onNavigate?: () => void;
  /** Shown below the field while there are no suggestions. */
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [options, setOptions] = useState<Option[]>([]);
  const query = useDebouncedValue(value.trim(), 250);

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    fetch(`/api/search/suggest?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Suggestions>) : Promise.reject(new Error(String(r.status)))))
      .then(({ topics, articles }) => {
        setOptions([
          ...topics.map((t) => ({ href: searchPath(t), label: t, detail: "Topic" })),
          ...articles.map((a) => ({ href: articlePath(a), label: a.title, detail: a.source })),
        ]);
        setActive(-1);
      })
      .catch(() => {}); // Suggestions are a convenience; searching still works without them.
    return () => controller.abort();
  }, [query]);

  const visible = open && value.trim().length >= 2 && options.length > 0;

  const go = (href: string) => {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // In the dialog, Escape closes the dialog itself.
    if (event.key === "Escape" && !inline) setOpen(false);
    if (!visible || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    // -1 is the text field itself, so arrowing past either end returns to it.
    setActive((i) => ((i + 1 + step + options.length + 1) % (options.length + 1)) - 1);
  };

  return (
    <form
      role="search"
      action="/search"
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        const selected = visible ? options[active] : undefined;
        if (selected) go(selected.href);
        else if (value.trim()) go(searchPath(value.trim()));
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Search className="pointer-events-none absolute top-5 left-5 size-5 text-muted-foreground" aria-hidden />
      <input
        type="search"
        name="q"
        value={value}
        maxLength={100}
        autoFocus={autoFocus}
        autoComplete="off"
        placeholder="Search the news"
        aria-label="Search the news"
        role="combobox"
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={visible && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className={cn(
          "h-15 w-full pr-5 pl-13 text-lg placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
          inline ? "border-b bg-transparent outline-none" : "rounded-full bg-card",
        )}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!visible}
        className={cn("p-2", !inline && "absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-3xl border bg-popover shadow-2xl")}
      >
        {options.map((option, i) => (
          <li
            key={option.href}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => go(option.href)}
            onMouseMove={() => setActive(i)}
            className={cn("flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5", i === active && "bg-accent")}
          >
            {option.detail === "Topic" ? (
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-hay text-hay-foreground"><Hash className="size-4" aria-hidden /></span>
            ) : (
              <SourceAvatar name={option.detail} className="size-8 text-xs" />
            )}
            <span className="min-w-0">
              <span className="line-clamp-2 leading-snug font-medium">{option.label}</span>
              <span className="text-sm text-muted-foreground">{option.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {!visible && children}
    </form>
  );
}
