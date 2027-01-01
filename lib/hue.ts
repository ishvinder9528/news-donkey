import type { CSSProperties } from "react";

/** Sets the colour used by the "hue" class. */
export const hueStyle = (hue: number) => ({ "--hue": hue }) as CSSProperties;

/** A steady colour for a name, so a publisher always looks the same. */
export function hueFromName(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}
