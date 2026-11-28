"use client";

import { useEffect } from "react";

/**
 * Tells the site header whether the hero photo is on screen (`data-over-hero`). After a client
 * navigation Next keeps the previous page in the DOM but hidden (React Activity), so CSS alone
 * (`body:has([data-hero-photo])`) would still see the hero on /login. Effects are cleaned up when
 * the page is hidden, so this flag is "false" whenever the hero isn't the visible page.
 */
export function HeroHeaderMode() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;
    header.dataset.overHero = "true";
    // The scrolled flag may be stale from another page; re-check once the navigation's scroll settles.
    const frame = requestAnimationFrame(() => window.dispatchEvent(new Event("scroll")));
    return () => {
      cancelAnimationFrame(frame);
      header.dataset.overHero = "false";
    };
  }, []);
  return null;
}
