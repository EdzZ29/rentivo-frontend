"use client";

import { useEffect } from "react";

/**
 * Reveal on scroll (Amendment 1, FR-031; research R14). Adds `in-view` to each `.reveal` element
 * the first time it enters the viewport, so it fades in once and stays fully visible. Sections that
 * stream in later are picked up too. Content is only hidden after this runs (`html.reveal-on`), so
 * without JavaScript — or with reduced motion — everything is simply shown.
 */
export function RevealObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const root = document.documentElement;
    const seen = new WeakSet<Element>();
    const intersection = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("in-view");
          intersection.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const watch = (scope: ParentNode) => {
      for (const element of scope.querySelectorAll(".reveal")) {
        if (seen.has(element)) continue;
        seen.add(element);
        intersection.observe(element);
      }
    };

    watch(document);
    root.classList.add("reveal-on");
    const mutations = new MutationObserver(() => watch(document));
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      intersection.disconnect();
      root.classList.remove("reveal-on");
    };
  }, []);

  return null;
}
