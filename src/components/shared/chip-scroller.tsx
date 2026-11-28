"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const ARROW =
  "absolute top-1/2 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-[var(--shadow-pop)] transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex";

/**
 * Horizontal chip row that scrolls: swipe/trackpad everywhere, plus left/right arrow buttons on
 * larger screens. Arrows and the edge fade show only on a side that has more chips to reveal.
 * Without JavaScript it is still a plain scrollable row.
 */
export function ChipScroller({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const measure = () => {
      const left = row.scrollLeft > 4;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    const resize = new ResizeObserver(measure);
    resize.observe(row);
    for (const child of row.children) resize.observe(child);
    row.addEventListener("scroll", measure, { passive: true });
    return () => {
      resize.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, []);

  const scroll = (direction: 1 | -1) => {
    const row = ref.current;
    if (!row) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        className={cn("scrollbar-none overflow-x-auto", edges.left && "fade-left", edges.right && "fade-right", className)}
      >
        {children}
      </div>
      {edges.left && (
        <button type="button" aria-label="Scroll categories left" onClick={() => scroll(-1)} className={cn(ARROW, "left-0")}>
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
      )}
      {edges.right && (
        <button type="button" aria-label="Scroll categories right" onClick={() => scroll(1)} className={cn(ARROW, "right-0")}>
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  );
}
