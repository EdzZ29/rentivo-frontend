"use client";

import { useId, useState, type MouseEvent } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { todayIso } from "@/features/landing/search-enhancer";
import {
  TIME_OPTIONS,
  addDays,
  durationLabel,
  formatDay,
  formatTime,
  splitDateTime,
  type BookingMode,
} from "./booking-modes";

/** Fields marked this way wait for the Search button instead of updating results on change. */
const DEFER = { "data-commit": "submit" } as const;

const BOX =
  "flex min-h-14 min-w-0 items-center gap-3 rounded-lg border border-line bg-surface px-3.5 transition-colors hover:border-input has-focus-visible:border-primary has-focus-visible:ring-3 has-focus-visible:ring-primary/20";
const FIELD_LABEL = "block text-[11px] leading-tight font-medium text-muted";
const FIELD_INPUT =
  "w-full min-w-0 bg-transparent text-sm font-semibold text-ink outline-none! placeholder:font-medium placeholder:text-muted/70";

interface BookingBarProps {
  mode: BookingMode;
  q?: string;
  city?: string;
  start?: string;
  end?: string;
  /** Current values of the mode's extras, by attribute key (`attr[key]` as in the address). */
  extraValues: Record<string, string>;
  /** Address without the keyword, for modes that don't show a keyword field. */
  clearKeywordHref: string;
  cityListId?: string;
}

/** A date shown as "Thu, Dec 3" with the native date input laid invisibly over it. */
function DateField({
  id,
  name,
  label,
  value,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className="relative min-w-0">
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <span aria-hidden="true" className={cn("block truncate text-sm font-semibold", value ? "text-ink" : "text-muted/70")}>
        {value ? formatDay(value) : "Add date"}
      </span>
      <input
        id={id}
        name={name}
        type="date"
        value={value}
        {...DEFER}
        onChange={(event) => onChange(event.currentTarget.value)}
        // Dates in the past can't be booked; set lazily so render has no clock.
        onFocus={(event) => {
          event.currentTarget.min = todayIso();
        }}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker?.();
          } catch {
            // Some browsers only allow the picker from certain gestures; the input still works.
          }
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </span>
  );
}

function TimeField({ name, label, value, onChange }: { name: string; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <select
      name={name}
      aria-label={label}
      value={value}
      {...DEFER}
      onChange={(event) => onChange(event.currentTarget.value)}
      className="shrink-0 cursor-pointer appearance-none self-end rounded bg-transparent text-sm font-semibold text-ink outline-none! hover:text-primary focus-visible:text-primary"
    >
      {TIME_OPTIONS.map((time) => (
        <option key={time} value={time}>
          {formatTime(time)}
        </option>
      ))}
    </select>
  );
}

/**
 * The booking bar on /rentals: location, the dates (and times) of the booking in the category's
 * own terms, and its length. Part of the browse form, so it works without JavaScript; with it, the
 * dates fill in sensibly and are checked before searching.
 */
export function BookingBar({ mode, q, city, start, end, extraValues, clearKeywordHref, cityListId }: BookingBarProps) {
  const id = useId();
  const initialStart = splitDateTime(start);
  const initialEnd = splitDateTime(end);
  const [startDate, setStartDate] = useState(initialStart.date);
  const [endDate, setEndDate] = useState(initialEnd.date);
  const [startTime, setStartTime] = useState(initialStart.time || mode.defaultStartTime);
  const [endTime, setEndTime] = useState(initialEnd.time || mode.defaultEndTime);
  const [error, setError] = useState<string | null>(null);

  const startKey = `${startDate}T${mode.withTime ? startTime : "00:00"}`;
  const endKey = `${endDate}T${mode.withTime ? endTime : "00:00"}`;
  const duration = durationLabel(mode, startDate, endDate, startTime, endTime);

  const changeStart = (value: string) => {
    setStartDate(value);
    setError(null);
    // Keep the return after the pick-up: fill or move it by the mode's usual length.
    if (value && (!endDate || endDate < value || (endDate === value && mode.defaultSpanDays > 0))) {
      setEndDate(addDays(value, mode.defaultSpanDays));
    }
  };

  const check = (event: MouseEvent<HTMLButtonElement>) => {
    const today = todayIso();
    let problem: string | null = null;
    if (startDate && startDate < today) problem = `${mode.startLabel} can't be in the past.`;
    else if (endDate && !startDate) problem = `Choose a ${mode.startLabel.toLowerCase()} date too.`;
    else if (startDate && endDate && endKey <= startKey) problem = `${mode.endLabel} must be after ${mode.startLabel.toLowerCase()}.`;
    setError(problem);
    if (problem) event.preventDefault();
  };

  return (
    <div className="rounded-xl bg-surface p-3 shadow-[var(--shadow-float)] sm:p-4">
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto]">
        <div className={cn("grid gap-2", mode.withKeyword && "sm:grid-cols-2")}>
          {mode.withKeyword && (
            <div className={BOX}>
              <Search aria-hidden="true" className="size-5 shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <label htmlFor={`${id}-q`} className={FIELD_LABEL}>
                  What do you need?
                </label>
                <input
                  id={`${id}-q`}
                  name="q"
                  type="search"
                  defaultValue={q ?? ""}
                  maxLength={100}
                  placeholder="Camera, drill, laptop…"
                  autoComplete="off"
                  {...DEFER}
                  className={FIELD_INPUT}
                />
              </span>
            </div>
          )}
          <div className={BOX}>
            <MapPin aria-hidden="true" className="size-5 shrink-0 text-muted" />
            <span className="min-w-0 flex-1">
              <label htmlFor={`${id}-city`} className={FIELD_LABEL}>
                {mode.locationLabel}
              </label>
              <input
                id={`${id}-city`}
                name="city"
                defaultValue={city ?? ""}
                maxLength={80}
                placeholder={mode.locationPlaceholder}
                autoComplete="address-level2"
                list={cityListId}
                {...DEFER}
                className={FIELD_INPUT}
              />
            </span>
          </div>
        </div>

        <div className={cn(BOX, "flex-wrap gap-y-1 py-2 sm:flex-nowrap")}>
          <CalendarDays aria-hidden="true" className="size-5 shrink-0 text-muted" />
          <div className="flex min-w-0 flex-1 items-end gap-2">
            <DateField id={`${id}-start`} name="start" label={mode.startLabel} value={startDate} onChange={changeStart} />
            {mode.withTime && <TimeField name="startTime" label={`${mode.startLabel} time`} value={startTime} onChange={setStartTime} />}
          </div>
          <span aria-hidden="true" className="px-1 text-muted">
            –
          </span>
          <div className="flex min-w-0 flex-1 items-end gap-2">
            <DateField
              id={`${id}-end`}
              name="end"
              label={mode.endLabel}
              value={endDate}
              onChange={(value) => {
                setEndDate(value);
                setError(null);
              }}
            />
            {mode.withTime && <TimeField name="endTime" label={`${mode.endLabel} time`} value={endTime} onChange={setEndTime} />}
          </div>
          {duration && (
            <span aria-live="polite" className="ml-auto shrink-0 rounded-full bg-subtle px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-ink">
              {duration}
            </span>
          )}
        </div>

        <button
          type="submit"
          onClick={check}
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-lg bg-primary px-8 text-base font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98]"
        >
          <Search aria-hidden="true" className="size-5" />
          Search
        </button>
      </div>

      {(mode.extras.length > 0 || (!mode.withKeyword && q)) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-sm">
          {mode.extras.map((extra) =>
            extra.kind === "check" ? (
              <label key={extra.key} className="inline-flex cursor-pointer items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  name={`attr[${extra.key}]`}
                  value="true"
                  defaultChecked={extraValues[extra.key] === "true"}
                  {...DEFER}
                  className="size-4 accent-[var(--color-primary)]"
                />
                {extra.label}
              </label>
            ) : (
              <label key={extra.key} className="inline-flex items-center gap-1.5 text-muted">
                {extra.label}:
                <select
                  name={`attrMin[${extra.key}]`}
                  defaultValue={extraValues[extra.key]?.split("..")[0] ?? ""}
                  {...DEFER}
                  className="cursor-pointer rounded bg-transparent font-semibold text-ink outline-none focus-visible:text-primary"
                >
                  <option value="">Any</option>
                  {extra.choices?.map((choice) => (
                    <option key={choice} value={choice}>
                      {choice}+ {extra.noun}
                    </option>
                  ))}
                </select>
              </label>
            ),
          )}
          {!mode.withKeyword && q && (
            <span className="inline-flex items-center gap-1.5 text-muted">
              <input type="hidden" name="q" value={q} />
              Keyword: <strong className="font-semibold text-ink">“{q}”</strong>
              <Link href={clearKeywordHref} scroll={false} className="inline-flex size-6 items-center justify-center rounded-full hover:bg-subtle">
                <X aria-hidden="true" className="size-3.5" />
                <span className="sr-only">Remove keyword</span>
              </Link>
            </span>
          )}
        </div>
      )}

      <p role="alert" className="mt-2 px-1 text-sm font-medium text-danger empty:hidden">
        {error}
      </p>
    </div>
  );
}
