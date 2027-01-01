/**
 * Hosts that next/image may resize. Keep this an allowlist: accepting any host
 * would let strangers use the deployment as a free image proxy. Images from
 * other hosts still display, loaded directly from the publisher.
 */
export const OPTIMIZED_IMAGE_HOSTS = [
  "ichef.bbci.co.uk",
  "i.guim.co.uk",
  "static01.nyt.com",
  "cdn.arstechnica.net",
  "media.npr.org",
  "npr.brightspotcdn.com",
];

export function canOptimize(src: string): boolean {
  try {
    return OPTIMIZED_IMAGE_HOSTS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

/**
 * Addresses to try in order for one picture. The New York Times feed links
 * originals of up to 750 KB; a 1024px version exists for most of them.
 */
export function imageCandidates(src: string): { src: string; optimize: boolean }[] {
  if (!canOptimize(src)) return [{ src, optimize: false }];
  const smaller = src.includes("static01.nyt.com") ? src.replace(/-mediumSquareAt3X(?=\.\w+$)/, "-jumbo") : src;
  return [
    ...(smaller === src ? [] : [{ src: smaller, optimize: true }]),
    { src, optimize: true },
    // The resizer may be busy or over its free quota, so finish with the publisher's own copy.
    { src, optimize: false },
  ];
}
