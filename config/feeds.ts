import type { Category } from "@/types/news";

export interface Feed {
  source: string;
  home: string;
  url: string;
}

const bbc = (path: string): Feed => ({
  source: "BBC News",
  home: "https://www.bbc.co.uk/news",
  url: `https://feeds.bbci.co.uk/${path}/rss.xml`,
});
const guardian = (path: string): Feed => ({
  source: "The Guardian",
  home: "https://www.theguardian.com",
  url: `https://www.theguardian.com/${path}/rss`,
});
const npr = (id: number): Feed => ({
  source: "NPR",
  home: "https://www.npr.org",
  url: `https://feeds.npr.org/${id}/rss.xml`,
});
const nyt = (section: string): Feed => ({
  source: "The New York Times",
  home: "https://www.nytimes.com",
  url: `https://rss.nytimes.com/services/xml/rss/nyt/${section}.xml`,
});

/** Public feeds used when no API key is configured. */
export const FEEDS: Record<Category, Feed[]> = {
  general: [
    bbc("news/world"),
    guardian("world"),
    nyt("World"),
    npr(1001),
    { source: "Al Jazeera", home: "https://www.aljazeera.com", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  ],
  technology: [
    bbc("news/technology"),
    guardian("technology"),
    nyt("Technology"),
    { source: "Ars Technica", home: "https://arstechnica.com", url: "https://feeds.arstechnica.com/arstechnica/index" },
  ],
  business: [bbc("news/business"), guardian("business"), nyt("Business"), npr(1006)],
  sports: [
    { ...bbc("sport"), source: "BBC Sport", home: "https://www.bbc.co.uk/sport" },
    guardian("sport"),
    nyt("Sports"),
    { source: "ESPN", home: "https://www.espn.com", url: "https://www.espn.com/espn/rss/news" },
  ],
  entertainment: [bbc("news/entertainment_and_arts"), guardian("culture"), nyt("Arts"), npr(1008)],
  health: [bbc("news/health"), guardian("society/health"), nyt("Health"), npr(1128)],
  science: [bbc("news/science_and_environment"), guardian("science"), nyt("Science"), npr(1007)],
  politics: [bbc("news/politics"), guardian("politics"), nyt("Politics"), npr(1014)],
};
