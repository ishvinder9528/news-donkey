import Link from "next/link";
import { Suspense } from "react";
import { CATEGORY_META } from "@/config/categories";
import { site } from "@/config/site";
import { getNews } from "@/services/news";
import { CATEGORIES } from "@/types/news";
import { LogoBadge } from "./logo";

const READING: [string, string][] = [
  ["/latest", "Latest news"],
  ["/search", "Search"],
  ["/saved", "Saved stories"],
  ["/history", "Reading history"],
];

export function Footer() {
  return (
    <footer className="page-width mt-20 pb-28 lg:pb-6">
      <div className="overflow-hidden rounded-4xl bg-[#15181d] px-6 pt-10 text-white sm:px-10 sm:pt-14">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <LogoBadge className="size-14 rounded-3xl" />
            <p className="mt-5 max-w-sm text-2xl leading-snug font-semibold tracking-tight">{site.tagline}</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
              Headlines and summaries belong to their publishers, and every story links to the original.
            </p>
            <Suspense>
              <Attribution />
            </Suspense>
          </div>
          <FooterList title="Sections" links={CATEGORIES.map((c) => [`/category/${c}`, CATEGORY_META[c].label])} className="columns-2" />
          <FooterList title="Your reading" links={READING} />
        </div>
        <p aria-hidden className="mt-10 -mb-[0.2em] text-center text-[13vw] leading-none font-extrabold tracking-tighter whitespace-nowrap text-white/8 select-none xl:text-[11.25rem]">
          News Donkey
        </p>
      </div>
    </footer>
  );
}

function FooterList({ title, links, className }: { title: string; links: [string, string][]; className?: string }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm text-white/65">{title}</h2>
      <ul className={`mt-3 font-medium ${className ?? ""}`}>
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="inline-block py-1.5 transition-colors hover:text-hay">{label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** NewsData.io's terms ask for a visible credit wherever its data is shown. */
async function Attribution() {
  const { provider } = await getNews();
  const credit = { newsdata: ["https://newsdata.io", "Powered by NewsData.io API"], gnews: ["https://gnews.io", "News from GNews"] }[
    provider as "newsdata" | "gnews"
  ];
  if (!credit) return null;
  return (
    <p className="mt-4 text-sm">
      <a href={credit[0]} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{credit[1]}</a>
    </p>
  );
}
