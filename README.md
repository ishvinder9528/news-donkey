# News Donkey

A fast news site that collects headlines from public news sources once an hour and serves every visitor from its own stored copy. Built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4 and shadcn/ui.

## Run it locally

Requires Node.js 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No key or account is needed: without one, News Donkey reads the public RSS feeds of the BBC, The Guardian, The New York Times, NPR, Al Jazeera, Ars Technica and ESPN.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

## News sources

Copy `.env.example` to `.env.local` to change the source, then restart the server.

| `NEWS_PROVIDER` | Key | Free limit | Delay | Notes |
|---|---|---|---|---|
| `rss` (default without a key) | No | None | None | Major publishers. Check each publisher's feed terms before commercial use. |
| `newsdata` (default with a key) | [NewsData.io](https://newsdata.io/register) | 200 requests a day | 12 hours | Broad mix, including small local outlets. Requires a visible credit, which the footer shows. |
| `gnews` | [GNews](https://gnews.io/register) | 100 requests a day | 12 hours | Free plan is for non-commercial use only. |
| `sample` | No | None | None | Invented placeholder stories from `data/sample-news.json`. Works offline. |

Each refresh makes one request per category. NewsData's quota covers all 8 categories every hour (192 requests a day). GNews's does not, so 4 categories are refreshed each hour in turn.

## How caching and refreshing work

```
Vercel Schedule (hourly) ──> /api/cron/refresh ──┐
Visit when news is stale ──> after the response ─┼─> refresher ──> news source
Refresh button ────────────> /api/refresh ───────┘       │
                                                         v
Visitors <── server memory (30 s) <── Redis or local JSON files
```

Only `services/refresher.ts` contacts a news source, and only when all of these are true:

1. **The news is at least an hour old.** The last success time is stored with the news. The scheduled job may run up to 15 minutes early, because Vercel does not guarantee the exact minute.
2. **No pause is active.** After a failure it waits 5 minutes, then 10, then 20, up to an hour. If the source says how long to wait, that is respected.
3. **Today's quota has room.** Requests are counted before they are sent.
4. **Nobody else is refreshing.** One lock is shared by all servers, and it expires after two minutes if its owner crashes.

Other behaviour:

- **Stale news is served immediately** while a refresh runs in the background. Visitors never wait for a news source, except the first visitor to a new deployment with nothing stored, who waits up to 10 seconds.
- **Stored news is replaced only after a successful fetch.** If a source is down, the last good copy stays up.
- **Two documents are stored:** a small `state` and a large `snapshot` of articles. Servers check the small one at most every 30 seconds and load the large one only when it has changed.
- **Duplicates** are removed by canonical URL and by identical headline. Stories are kept for 7 days, up to 60 per category.
- **The refresh button follows the same rules,** so pressing it repeatedly cannot use up the quota.

Searching, filtering, paging and suggestions all use stored news.

## Deploy to Vercel

1. Push the project to a Git repository and import it at https://vercel.com/new.
2. In the project, open **Storage**, choose **Upstash for Redis** (it has a free plan) and connect it. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Under **Settings > Environment Variables**, add:
   - `CRON_SECRET`: the output of `openssl rand -hex 32`
   - `NEWS_API_KEY`: only if you use NewsData.io or GNews
4. Redeploy so that the new variables take effect.
5. Check `https://your-site/api/status`. It should report `"storage":"redis"`.

`vercel.json` already defines the hourly schedule, which starts with the first production deployment. To fetch the first news without waiting for it:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-site/api/cron/refresh
```

**Redis is required on Vercel.** Without it, each server instance keeps its own copy in memory and fetches separately, so the limits above are not shared.

**Preview deployments** store news separately from production but use the same API key and quota. Set `NEWS_PROVIDER=rss` for the Preview environment to avoid spending it.

## Deploy to Netlify

1. Create a free Redis database at https://console.upstash.com and copy its REST URL and REST token.
2. Import the repository in Netlify. `netlify.toml` already has the build settings.
3. Under **Project configuration > Environment variables**, add `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `CRON_SECRET` and, if you use one, `NEWS_API_KEY`. Mark these four as secret. Other settings are not secret.
4. Deploy, then check that `/api/status` reports `"storage":"redis"`.

`netlify/functions/refresh-news.mts` refreshes the news every hour on the published site.

**"Secrets scanning found secrets in build":** the value of a variable marked secret also appears in the code. The deploy log names the variable and file. Check that the variable holds a real value, such as the *output* of `openssl rand -hex 32` and not the command itself. If a real key is in the code, remove it and create a new one.

## Hosting elsewhere

On a single long-running server, news is stored in `.cache/news` and Redis is optional. Have any scheduler call the `curl` command above every hour.

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/news?category=&source=&q=&page=&limit=` | Stored articles, paged |
| `GET /api/search/suggest?q=` | Search suggestions |
| `POST /api/refresh` | Refresh if due. 2 calls a minute per address |
| `GET /api/cron/refresh` | Scheduled refresh. Requires `CRON_SECRET` |
| `GET /api/status` | Health check |

Rate limits are counted per server instance. For strict limits across all instances, add a Vercel Firewall rule.

## Project layout

```
app/         Pages, API routes, sitemap, share image
components/  layout, news, search, library (saved and history), ui (shadcn)
config/      Categories, feeds, refresh settings, allowed image hosts
data/        Sample stories
hooks/       Debounce, saved stories and history
lib/         Providers, storage, normalising, rate limiting
services/    refresher (fetching rules), news (reading), queries (search, trending)
tests/       Unit tests
types/       Shared types
```

To add a news source, implement `NewsProvider` from `lib/providers/types.ts` and register it in `lib/providers/index.ts`. To change the RSS feeds, edit `config/feeds.ts`.

## Good to know

- **Full articles are not shown.** Free sources supply a summary or extract. Story pages show exactly that and link to the publisher.
- **Saved stories and history stay in the browser.** They are not sent to the server and do not sync between devices.
- **Images** from the hosts in `config/image-hosts.ts` are resized by Next.js. Others load directly from the publisher.
- **Missing stories** show a "no longer here" page with a `noindex` tag, but the HTTP status is 200 because the page has already started streaming.
