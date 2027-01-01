import { hueFromName, hueStyle } from "@/lib/hue";
import { cn } from "@/lib/utils";

/** A coloured monogram. Publisher logos are trademarks, so they are not used. */
export function SourceAvatar({ name, className }: { name: string; className?: string }) {
  const letters = name
    .replace(/^the\s+/i, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span aria-hidden style={hueStyle(hueFromName(name))} className={cn("hue grid size-6 shrink-0 place-items-center rounded-full bg-tint text-[0.625rem] font-bold text-tint-foreground", className)}>
      {letters}
    </span>
  );
}
