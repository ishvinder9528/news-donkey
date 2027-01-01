function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  // Set by Netlify to the site's main address.
  if (process.env.SITE_ID && process.env.URL) return process.env.URL.replace(/\/$/, "");
  return "http://localhost:3000";
}

export const site = {
  name: "News Donkey",
  tagline: "The day's news, carried to you.",
  description:
    "The latest headlines from trusted publishers in one fast, readable place. Updated every hour.",
  url: resolveSiteUrl(),
};

export const PAGE_SIZE = 18;
