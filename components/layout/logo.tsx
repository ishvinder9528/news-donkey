import { cn } from "@/lib/utils";

/** Uses the text colour for the head, so it works on any background. */
export function DonkeyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M15.500 22C9 17 6.500 9 9.500 2.500c5.500 2.500 10 9 10.500 17zM32.500 22C39 17 41.500 9 38.500 2.500 33 5 28.500 11.500 28 19.500z" fill="currentColor" />
      <path d="M13 23c0-5.500 4.500-8.500 11-8.500S35 17.500 35 23c0 4-1.500 7.500-2 12H15c-.5-4.500-2-8-2-12z" fill="currentColor" />
      <rect x="13.500" y="31" width="21" height="15" rx="7.500" fill="#fff" />
      <g fill="#ffcb2e">
        <circle cx="18.700" cy="25" r="1.700" />
        <circle cx="29.300" cy="25" r="1.700" />
      </g>
      <g fill="#17150c">
        <ellipse cx="20" cy="37.500" rx="1.400" ry="1.900" />
        <ellipse cx="28" cy="37.500" rx="1.400" ry="1.900" />
      </g>
    </svg>
  );
}

export function LogoBadge({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl bg-hay text-hay-foreground", className)}>
      <DonkeyMark className="size-3/4" />
    </span>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoBadge />
      <span className="text-lg leading-none font-bold tracking-tight whitespace-nowrap">News Donkey</span>
    </span>
  );
}
