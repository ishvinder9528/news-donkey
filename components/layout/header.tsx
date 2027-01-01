import Link from "next/link";
import { Bookmark, Clock } from "lucide-react";
import { Suspense } from "react";
import { SearchTrigger } from "@/components/search/search-dialog";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { Nav, NavList } from "./nav";
import { ThemeToggle } from "./theme-toggle";

export function Header() {
  return (
    <>
      <header className="sticky top-3 z-40 mx-auto w-full max-w-[84rem] px-3 sm:px-5">
        <div className="glass flex h-16 items-center gap-1 rounded-full pr-2.5 pl-3">
          <Link href="/" aria-label="News Donkey, home" className="rounded-full">
            <Logo />
          </Link>
          <nav aria-label="Sections" className="mx-auto hidden xl:block">
            <Suspense fallback={<NavList />}>
              <Nav />
            </Suspense>
          </nav>
          <div className="ml-auto flex items-center gap-1 xl:ml-0">
            <SearchTrigger />
            <Button asChild variant="ghost" size="icon" className="hidden size-11 lg:inline-flex">
              <Link href="/history" aria-label="Reading history" title="Reading history"><Clock className="size-5" /></Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="hidden size-11 lg:inline-flex">
              <Link href="/saved" aria-label="Saved stories" title="Saved stories"><Bookmark className="size-5" /></Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <nav aria-label="Sections" className="no-scrollbar mt-5 overflow-x-auto px-4 sm:px-6 xl:hidden">
        <Suspense fallback={<NavList strip />}>
          <Nav strip />
        </Suspense>
      </nav>
    </>
  );
}
