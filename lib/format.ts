const DIVISIONS: [number, Intl.RelativeTimeFormatUnit][] = [
  [60, "second"],
  [60, "minute"],
  [24, "hour"],
  [7, "day"],
];
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
const absolute = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const withTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export function timeAgo(iso: string): string {
  let value = (Date.parse(iso) - Date.now()) / 1000;
  if (Number.isNaN(value)) return "";
  if (value > -45) return "just now";
  for (const [size, unit] of DIVISIONS) {
    if (Math.abs(value) < size) return relative.format(Math.round(value), unit);
    value /= size;
  }
  return absolute.format(new Date(iso));
}

export const fullDate = (iso: string) => `${withTime.format(new Date(iso))} UTC`;
export const today = () => weekday.format(new Date());

export function articlePath({ id, title }: { id: string; title: string }): string {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 70)
    .replace(/^-+|-+$/g, "");
  return `/article/${slug ? `${slug}-` : ""}${id}`;
}

/** The id is always the last 16 characters, so links survive a changed headline. */
export function articleIdFromSlug(slug: string): string | null {
  return slug.match(/(?:^|-)([a-f0-9]{16})$/)?.[1] ?? null;
}
