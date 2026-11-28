"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronDown } from "lucide-react";
import { CategoryIcon } from "@/components/brand/category-icon";
import { cn } from "@/lib/utils";

export interface MenuColumn {
  title: string;
  links: { label: string; href: string; iconKey: string }[];
}

const CLOSE_DELAY_MS = 150;

/**
 * "Rent now" in the header: a full-width panel of category columns (mega menu). Opens on hover,
 * click, or Enter/Space; closes on Escape, on leaving it, and after choosing a link.
 */
export function RentNowMenu({ columns }: { columns: MenuColumn[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = () => {
    cancelClose();
    setOpen(true);
  };
  const hideSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };

  // Close after navigating (a link in the panel, Back, or anywhere else).
  const location = `${pathname}?${searchParams.toString()}`;
  const [seenLocation, setSeenLocation] = useState(location);
  if (seenLocation !== location) {
    setSeenLocation(location);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => cancelClose, []);

  return (
    <div onMouseEnter={show} onMouseLeave={hideSoon}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        // Keyboard (detail 0) toggles; a mouse click keeps it open, since hovering already opened it.
        onClick={(event) => (event.detail === 0 ? setOpen((value) => !value) : show())}
        className="inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-sm font-medium text-[color:var(--hdr-fg)] transition-[background-color] hover:bg-[color:var(--hdr-hover)]"
      >
        Rent now
        <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>

      <div
        id={panelId}
        hidden={!open}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null) && event.relatedTarget !== triggerRef.current) setOpen(false);
        }}
        className="absolute inset-x-0 top-full border-t-2 border-primary bg-subtle shadow-[var(--shadow-pop)]"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-4 gap-8 px-8 py-8">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="border-b border-line pb-2.5 text-sm font-bold tracking-wide text-navy uppercase">{column.title}</p>
              <ul className="mt-3 flex flex-col gap-0.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-[15px] font-medium text-navy transition-colors hover:bg-surface hover:text-primary"
                    >
                      <CategoryIcon iconKey={link.iconKey} className="size-4 shrink-0 text-primary" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-8 py-3.5">
            <p className="text-sm text-muted">Cars, homes, gadgets and equipment from trusted owners across the Philippines.</p>
            <Link
              href="/rentals"
              onClick={() => setOpen(false)}
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Browse all rentals
              <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
