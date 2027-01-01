"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CATEGORY_META } from "@/config/categories";
import { cn } from "@/lib/utils";
import { CATEGORIES } from "@/types/news";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/latest", label: "Latest" },
  ...CATEGORIES.map((c) => ({ href: `/category/${c}`, label: CATEGORY_META[c].label })),
];

/** Also used, with no path, as the placeholder before the current page is known. */
export function NavList({ pathname, strip }: { pathname?: string; strip?: boolean }) {
  return (
    <ul className={cn("flex", strip ? "gap-2" : "gap-0.5")}>
      {LINKS.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "block rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                strip ? "px-4 py-2.5" : "px-3 py-2",
                active
                  ? "bg-foreground text-background"
                  : strip
                    ? "bg-card text-muted-foreground hover:text-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Nav({ strip }: { strip?: boolean }) {
  return <NavList pathname={usePathname()} strip={strip} />;
}
