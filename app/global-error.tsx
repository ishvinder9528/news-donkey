"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "20vh 1rem" }}>
        <h1>News Donkey didn&apos;t load</h1>
        <p>Something went wrong on our side.</p>
        <button type="button" onClick={reset} style={{ padding: "0.75rem 1.25rem", fontSize: "1rem" }}>Try again</button>
      </body>
    </html>
  );
}
