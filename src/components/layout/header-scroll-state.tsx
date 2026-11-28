"use client";

import { useEffect } from "react";

const THRESHOLD_PX = 24;

/**
 * Marks the site header `data-scrolled="true" | "false"` so CSS can switch it from transparent with
 * white text (over the home hero photo) to solid white with navy text once the page is scrolled.
 * The attribute is set after hydration and never rendered by React, so it can't cause a mismatch.
 */
export function HeaderScrollState() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;

    const update = () => {
      header.dataset.scrolled = String(window.scrollY > THRESHOLD_PX);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      delete header.dataset.scrolled;
    };
  }, []);

  return null;
}
