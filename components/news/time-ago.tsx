import { fullDate, timeAgo } from "@/lib/format";

export function TimeAgo({ date }: { date: string }) {
  // The wording can change between the server render and hydration.
  return (
    <time dateTime={date} title={fullDate(date)} suppressHydrationWarning>
      {timeAgo(date)}
    </time>
  );
}
