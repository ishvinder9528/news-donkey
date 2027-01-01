import { CATEGORIES, type Category } from "@/types/news";

export const CATEGORY_META: Record<Category, { label: string; description: string; /** Colour, as an OKLCH hue angle. */ hue: number }> = {
  general: { label: "General", description: "The main stories from around the world.", hue: 255 },
  technology: { label: "Technology", description: "Software, hardware, AI and the companies behind them.", hue: 295 },
  business: { label: "Business", description: "Markets, companies and the economy.", hue: 160 },
  sports: { label: "Sports", description: "Results, fixtures and stories from every code.", hue: 40 },
  entertainment: { label: "Entertainment", description: "Film, television, music and the arts.", hue: 350 },
  health: { label: "Health", description: "Medicine, public health and wellbeing.", hue: 190 },
  science: { label: "Science", description: "Research, space and the natural world.", hue: 230 },
  politics: { label: "Politics", description: "Elections, policy and government.", hue: 20 },
};

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}
