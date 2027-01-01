"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const COOLDOWN_SECONDS = 60;

interface RefreshResponse {
  status: "refreshed" | "fresh" | "waiting" | "locked" | "over-budget" | "failed";
  lastSuccessAt: string | null;
  nextRefreshAt: string | null;
}

function minutesUntil(iso: string | null): string {
  const minutes = iso ? Math.max(1, Math.ceil((Date.parse(iso) - Date.now()) / 60_000)) : null;
  if (!minutes) return "soon";
  if (minutes > 90) return `in about ${Math.round(minutes / 60)} hours`;
  return `in ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

function announce({ status, lastSuccessAt, nextRefreshAt }: RefreshResponse) {
  const next = minutesUntil(nextRefreshAt);
  if (status === "refreshed") toast.success("New stories have arrived.");
  else if (status === "locked") toast.info("New stories are on their way. Check back in a moment.");
  else if (status === "fresh") {
    toast.info("You have the latest stories.", {
      description: `Updated ${lastSuccessAt ? timeAgo(lastSuccessAt) : "recently"}. The next update is due ${next}.`,
    });
  } else toast.warning("The news source isn't responding.", { description: `Showing the last stories we have. Trying again ${next}.` });
}

export function RefreshButton() {
  const router = useRouter();
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const refresh = () =>
    startTransition(async () => {
      try {
        const response = await fetch("/api/refresh", { method: "POST" });
        if (response.status === 429) {
          const { retryAfter } = (await response.json()) as { retryAfter: number };
          setCooldown(retryAfter);
          toast.info(`You can refresh again in ${retryAfter} seconds.`);
          return;
        }
        if (!response.ok) throw new Error(String(response.status));
        announce((await response.json()) as RefreshResponse);
        setCooldown(COOLDOWN_SECONDS);
        router.refresh();
      } catch {
        toast.error("Couldn't refresh.", { description: "Check your connection and try again." });
      }
    });

  return (
    <button
      type="button"
      onClick={refresh}
      disabled={pending || cooldown > 0}
      className="inline-flex h-9 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-85 disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100"
    >
      <RefreshCw className={cn("size-3.5", pending && "animate-spin")} aria-hidden />
      {pending ? "Refreshing" : cooldown > 0 ? <span className="tabular-nums">Refresh in {cooldown}s</span> : "Refresh"}
    </button>
  );
}
