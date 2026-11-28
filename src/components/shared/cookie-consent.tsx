"use client";

import { useId, useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";

/**
 * Cookie consent (bottom-right banner). The site's own cookies (sign-in session) are essential and
 * always set; the visitor's choice here applies to optional cookies such as analytics, which must
 * check `hasOptionalCookieConsent()` before they load. The choice is kept for a year in a
 * non-secret, readable cookie and can be changed from "Cookie settings" in the footer.
 */

const COOKIE = "rentivo_consent";
const MAX_AGE_S = 365 * 24 * 60 * 60;
const EVENT = "rentivo:consent";

export type ConsentChoice = "accepted" | "denied";

function readChoice(): ConsentChoice | null {
  const match = document.cookie.match(/(?:^|;\s*)rentivo_consent=(accepted|denied)/);
  return (match?.[1] as ConsentChoice | undefined) ?? null;
}

/** True only when the visitor accepted optional cookies. */
export function hasOptionalCookieConsent(): boolean {
  return typeof document !== "undefined" && readChoice() === "accepted";
}

let reopened = false;

function saveChoice(choice: ConsentChoice) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${choice}; Path=/; Max-Age=${MAX_AGE_S}; SameSite=Lax${secure}`;
  reopened = false;
  window.dispatchEvent(new Event(EVENT));
}

/** Shows the banner again (footer "Cookie settings"). */
export function openCookieSettings() {
  reopened = true;
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
};
/** "show" | "hide"; the server and first client render say "hide", so there is no hydration mismatch. */
const getSnapshot = () => (reopened || readChoice() === null ? "show" : "hide");
const getServerSnapshot = () => "hide";

export function CookieConsent() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const titleId = useId();
  const textId = useId();
  if (state === "hide") return null;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={textId}
      className="fixed inset-x-4 bottom-4 z-[60] rounded-2xl bg-navy p-5 text-white shadow-[var(--shadow-pop)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[26rem] sm:p-6"
    >
      <h2 id={titleId} className="flex items-center justify-center gap-2 text-base font-semibold">
        <Cookie aria-hidden="true" className="size-5" />
        Manage cookie consent
      </h2>
      <p id={textId} className="mt-3 text-sm leading-relaxed text-white/85">
        We use essential cookies to keep you signed in and the site secure. With your consent, we&apos;ll also use
        optional cookies to understand how Rentivo is used and improve it. Saying no won&apos;t affect booking or
        listing rentals, and you can change your choice anytime from &ldquo;Cookie settings&rdquo; in the footer.
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => saveChoice("accepted")}
          className="h-11 rounded-lg bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => saveChoice("denied")}
          className="h-11 rounded-lg bg-white text-sm font-semibold text-navy transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Deny
        </button>
      </div>
    </section>
  );
}

/** Footer link that reopens the banner. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      Cookie settings
    </button>
  );
}
