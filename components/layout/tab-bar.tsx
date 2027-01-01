"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Clock, House, LayoutGrid, Search, Zap } from "lucide-react";
import { useState } from "react";
import { CategoryIcon } from "@/components/news/category";
import { openSearch } from "@/components/search/search-dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATEGORY_META } from "@/config/categories";
import { hueStyle } from "@/lib/hue";
import { cn } from "@/lib/utils";
import { CATEGORIES } from "@/types/news";

const item = "flex h-14 flex-1 flex-col items-center justify-center gap-1 rounded-full text-[0.6875rem] font-medium text-muted-foreground transition-colors";

/** Main navigation on phones and tablets, within reach of a thumb. */
export function TabBar({ pathname }: { pathname?: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const tab = (href: string, label: string, Icon: typeof House) => {
    const active = pathname === href;
    return (
      <Link href={href} aria-current={active ? "page" : undefined} className={cn(item, active && "bg-hay text-hay-foreground")}>
        <Icon className="size-5" aria-hidden />
        {label}
      </Link>
    );
  };

  return (
    <nav aria-label="Main" className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md rounded-full p-1.5 lg:hidden">
      {tab("/", "Home", House)}
      {tab("/latest", "Latest", Zap)}
      <button type="button" onClick={openSearch} className={item}>
        <Search className="size-5" aria-hidden />
        Search
      </button>
      {tab("/saved", "Saved", Bookmark)}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className={item}>
          <LayoutGrid className="size-5" aria-hidden />
          Sections
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-4xl pb-8">
          <SheetHeader className="p-6 pb-4">
            <SheetTitle className="text-2xl font-bold tracking-tight">Sections</SheetTitle>
            <SheetDescription className="sr-only">Browse News Donkey by section</SheetDescription>
          </SheetHeader>
          <ul className="grid grid-cols-2 gap-3 px-6">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <Link href={`/category/${c}`} onClick={close} style={hueStyle(CATEGORY_META[c].hue)} className="hue flex h-24 flex-col justify-between rounded-3xl bg-tint p-4 text-base font-semibold text-tint-foreground">
                  <CategoryIcon category={c} className="size-6" />
                  {CATEGORY_META[c].label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/history" onClick={close} className="mx-6 mt-3 flex items-center gap-3 rounded-3xl bg-secondary p-4 text-base font-semibold">
            <Clock className="size-5" aria-hidden /> Reading history
          </Link>
        </SheetContent>
      </Sheet>
    </nav>
  );
}

export function CurrentTabBar() {
  return <TabBar pathname={usePathname()} />;
}
