"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** A row that scrolls sideways by touch, trackpad, keyboard or the arrow buttons. */
export function Carousel({ label, children }: { label: string; children: React.ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => {
      const start = element.scrollLeft < 8;
      const end = element.scrollLeft + element.clientWidth > element.scrollWidth - 8;
      setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const move = (direction: 1 | -1) =>
    track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: "smooth" });
  const arrow = "grid size-11 place-items-center rounded-full bg-card transition-colors hover:bg-foreground hover:text-background disabled:pointer-events-none disabled:opacity-35";

  return (
    <div>
      <ul
        ref={track}
        aria-label={label}
        className="no-scrollbar -mx-4 -mt-2 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-6 sm:-mx-6 sm:scroll-px-6 sm:px-6 *:w-[17.5rem] *:shrink-0 *:snap-start sm:*:w-80"
      >
        {children}
      </ul>
      <div className="flex justify-end gap-2 max-md:hidden">
        <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label={`Previous: ${label}`} className={arrow}>
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label={`Next: ${label}`} className={arrow}>
          <ArrowRight className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
