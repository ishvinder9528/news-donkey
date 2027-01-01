import { Atom, Clapperboard, Cpu, Globe, HeartPulse, Landmark, TrendingUp, Trophy } from "lucide-react";
import { CATEGORY_META } from "@/config/categories";
import { hueStyle } from "@/lib/hue";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/news";

const ICONS = {
  general: Globe,
  technology: Cpu,
  business: TrendingUp,
  sports: Trophy,
  entertainment: Clapperboard,
  health: HeartPulse,
  science: Atom,
  politics: Landmark,
} satisfies Record<Category, typeof Globe>;

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = ICONS[category];
  return <Icon className={className} aria-hidden />;
}

export function CategoryChip({ category, className }: { category: Category; className?: string }) {
  const { label, hue } = CATEGORY_META[category];
  return (
    <span style={hueStyle(hue)} className={cn("hue inline-flex items-center gap-1.5 rounded-full bg-tint px-3 py-1.5 text-xs font-semibold text-tint-foreground", className)}>
      <CategoryIcon category={category} className="size-3.5" />
      {label}
    </span>
  );
}
