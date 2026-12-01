"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { INPUT } from "@/features/auth/form-parts";
import { TIME_OPTIONS, addDays, formatTime } from "@/features/browse/booking-modes";
import { joinLocal } from "./booking-model";

interface Props {
  /** Where the form goes: the checkout page of this listing. */
  action: string;
  startLabel: string;
  endLabel: string;
  withTime: boolean;
  defaultStartTime: string;
  defaultEndTime: string;
  defaultSpanDays: number;
  /** Today in Manila, `YYYY-MM-DD` (from the server, so it matches the API's clock). */
  today: string;
  initialStart?: string;
  initialEnd?: string;
  error?: string;
  submitLabel?: string;
}

const SELECT = cn(INPUT, "w-28 shrink-0");

/** Choose the rental period, then continue to checkout (a GET form: works without JavaScript too). */
export function BookingBox({
  action,
  startLabel,
  endLabel,
  withTime,
  defaultStartTime,
  defaultEndTime,
  defaultSpanDays,
  today,
  initialStart,
  initialEnd,
  error,
  submitLabel = "Continue to book",
}: Props) {
  const [startDate, setStartDate] = useState(initialStart?.slice(0, 10) ?? "");
  const [startTime, setStartTime] = useState(initialStart?.slice(11, 16) || defaultStartTime);
  const [endDate, setEndDate] = useState(initialEnd?.slice(0, 10) ?? "");
  const [endTime, setEndTime] = useState(initialEnd?.slice(11, 16) || defaultEndTime);
  const [problem, setProblem] = useState<string | null>(null);

  const start = joinLocal(startDate, withTime ? startTime : defaultStartTime);
  const end = joinLocal(endDate, withTime ? endTime : defaultEndTime);

  return (
    <form
      action={action}
      method="get"
      noValidate
      onSubmit={(event) => {
        const message = !startDate || !endDate ? "Choose both dates." : end <= start ? `${endLabel} must be after ${startLabel.toLowerCase()}.` : null;
        setProblem(message);
        if (message) event.preventDefault();
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="start" value={start} />
      <input type="hidden" name="end" value={end} />
      <div>
        <label htmlFor="book-start" className="mb-1.5 block text-sm font-semibold text-ink">
          {startLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="book-start"
            type="date"
            min={today}
            value={startDate}
            onChange={(event) => {
              setStartDate(event.target.value);
              if (event.target.value && (!endDate || endDate <= event.target.value)) {
                setEndDate(addDays(event.target.value, defaultSpanDays));
              }
            }}
            className={INPUT}
          />
          {withTime && (
            <select aria-label={`${startLabel} time`} value={startTime} onChange={(event) => setStartTime(event.target.value)} className={SELECT}>
              {TIME_OPTIONS.map((time) => (
                <option key={time} value={time}>
                  {formatTime(time)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <div>
        <label htmlFor="book-end" className="mb-1.5 block text-sm font-semibold text-ink">
          {endLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="book-end"
            type="date"
            min={startDate || today}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className={INPUT}
          />
          {withTime && (
            <select aria-label={`${endLabel} time`} value={endTime} onChange={(event) => setEndTime(event.target.value)} className={SELECT}>
              {TIME_OPTIONS.map((time) => (
                <option key={time} value={time}>
                  {formatTime(time)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {(problem ?? error) && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {problem ?? error}
        </p>
      )}
      <button
        type="submit"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-base font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <CalendarDays aria-hidden="true" className="size-5" />
        {submitLabel}
      </button>
    </form>
  );
}
