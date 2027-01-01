/**
 * Netlify's hourly job. It calls the same protected endpoint that Vercel's schedule
 * uses, so the refresh rules live in one place. Runs only on the published site.
 */
export default async function refreshNews() {
  const { URL: siteUrl, CRON_SECRET: secret } = process.env;
  if (!siteUrl || !secret) throw new Error("CRON_SECRET is not set, so the news cannot be refreshed");

  const response = await fetch(`${siteUrl}/api/cron/refresh`, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(28_000), // Scheduled functions are stopped after 30 seconds.
  });
  console.log(response.status, await response.text());
  if (!response.ok) throw new Error(`Refresh failed with status ${response.status}`);
}

export const config = { schedule: "@hourly" };
