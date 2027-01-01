import { ImageResponse } from "next/og";
import { site } from "@/config/site";

export const alt = `${site.name}. ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", background: "#ffcb2e", color: "#17150c", padding: 72 }}>
        <svg width="220" height="220" viewBox="0 0 48 48">
          <path d="M15.5 22C9 17 6.5 9 9.5 2.5c5.5 2.5 10 9 10.5 17zM32.5 22C39 17 41.5 9 38.5 2.5 33 5 28.5 11.5 28 19.5z" fill="#17150c" />
          <path d="M13 23c0-5.5 4.5-8.5 11-8.5S35 17.5 35 23c0 4-1.5 7.5-2 12H15c-.5-4.5-2-8-2-12z" fill="#17150c" />
          <rect x="13.5" y="31" width="21" height="15" rx="7.5" fill="#fff" />
          <circle cx="18.7" cy="25" r="1.7" fill="#ffcb2e" />
          <circle cx="29.3" cy="25" r="1.7" fill="#ffcb2e" />
        </svg>
        <div style={{ fontSize: 132, fontWeight: 900, letterSpacing: -5, marginTop: 36, lineHeight: 1 }}>{site.name}</div>
        <div style={{ fontSize: 44, marginTop: 20 }}>{site.tagline}</div>
      </div>
    ),
    size,
  );
}
