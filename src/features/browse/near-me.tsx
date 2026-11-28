"use client";

import { useState } from "react";
import { LocateFixed, Loader2 } from "lucide-react";
import { useBrowse } from "./browse-form";

const TIMEOUT_MS = 10_000;
const round3 = (value: number) => Math.round(value * 1000) / 1000;

/**
 * "Near me" (US3, FR-015): asks for the location only when chosen, rounds it to ~100 m, and adds
 * it to the address with distance sort. Denied, unavailable or slow: a message, results unchanged.
 */
export function NearMeButton() {
  const { navigate } = useBrowse();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const locate = () => {
    setMessage(null);
    if (!("geolocation" in navigator)) {
      setMessage("Your browser can't share a location. Search by city instead.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        const url = new URL(window.location.href);
        url.searchParams.set("lat", String(round3(coords.latitude)));
        url.searchParams.set("lng", String(round3(coords.longitude)));
        url.searchParams.delete("radiusKm");
        url.searchParams.delete("page");
        url.searchParams.set("sort", "distance");
        navigate(`${url.pathname}?${url.searchParams.toString()}`);
      },
      (error) => {
        setBusy(false);
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? "Location access was blocked. Allow it in your browser, or search by city instead."
            : error.code === error.TIMEOUT
              ? "Finding your location took too long. Try again, or search by city instead."
              : "We couldn't find your location. Search by city instead.",
        );
      },
      { timeout: TIMEOUT_MS, maximumAge: 300_000 },
    );
  };

  return (
    <div>
      <button
        type="button"
        onClick={locate}
        disabled={busy}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle disabled:cursor-progress disabled:opacity-70"
      >
        {busy ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <LocateFixed aria-hidden="true" className="size-4" />}
        {busy ? "Finding you…" : "Near me"}
      </button>
      {message && (
        <p role="status" className="mt-2 text-xs text-muted">
          {message}
        </p>
      )}
    </div>
  );
}
