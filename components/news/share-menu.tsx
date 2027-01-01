"use client";

import { Link2, Mail, Share2 } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ShareMenu({ title, url }: { title: string; url: string }) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const targets = [
    ["WhatsApp", `https://wa.me/?text=${t}%20${u}`],
    ["X", `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link", { description: url });
    }
  };
  const shareNatively = () => navigator.share({ title, url }).catch(() => {}); // Rejects when the reader cancels.

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold transition-colors hover:bg-accent">
        <Share2 className="size-4" aria-hidden /> Share
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className="w-52 p-1.5">
        <DropdownMenuItem onSelect={() => void copy()}><Link2 /> Copy link</DropdownMenuItem>
        <DropdownMenuItem asChild><a href={`mailto:?subject=${t}&body=${u}`}><Mail /> Email</a></DropdownMenuItem>
        {targets.map(([label, href]) => (
          <DropdownMenuItem key={label} asChild>
            <a href={href} target="_blank" rel="noopener noreferrer"><Share2 /> {label}</a>
          </DropdownMenuItem>
        ))}
        {/* Only rendered after a click, so the browser check is safe here. */}
        {typeof navigator !== "undefined" && "share" in navigator && (
          <DropdownMenuItem onSelect={() => void shareNatively()}><Share2 /> More options</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
