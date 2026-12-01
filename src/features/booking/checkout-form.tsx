"use client";

import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { Banknote, CreditCard, Loader2, Lock } from "lucide-react";
import type { BookingField } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { FieldError, FormAlert, INPUT } from "@/features/auth/form-parts";
import { createBookingAction, type BookingSubmitState } from "./actions";
import { DIAL_CODES, checkAnswers, checkContact, isRequired, sectionsOf, type ContactDraft, type RawAnswers } from "./booking-model";

const SECTION = "rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6";
const H2 = "text-xl font-bold text-navy";
const LABEL = "mb-1.5 block text-sm font-semibold text-ink";
const SELECT = cn(INPUT, "appearance-none");

function Labelled({ id, label, optional, error, help, children }: { id: string; label: string; optional?: boolean; error?: string; help?: string | null; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {children}
      {help && !error && <p className="mt-1.5 text-xs text-muted">{help}</p>}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function AnswerInput({ field, value, onChange, error, required }: { field: BookingField; value: string | boolean | undefined; onChange: (value: string | boolean) => void; error?: string; required: boolean }) {
  const id = `field-${useId()}`;
  const common = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    "aria-required": required || undefined,
  };
  if (field.type === "BOOLEAN") {
    return (
      <label className="flex cursor-pointer items-center gap-2.5 self-end pb-2 text-sm font-semibold text-ink sm:col-span-2">
        <input type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} className="size-4 accent-[var(--color-navy)]" />
        {field.label}
      </label>
    );
  }
  const text = typeof value === "string" ? value : "";
  const wide = field.type === "TEXT" && (field.max ?? 200) > 80;
  return (
    <div className={cn(wide && "sm:col-span-2")}>
      <Labelled id={id} label={field.label} optional={!required} error={error} help={field.help}>
        {field.type === "SELECT" ? (
          <select {...common} value={text} onChange={(event) => onChange(event.target.value)} className={SELECT}>
            <option value="">Choose…</option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            type={field.type === "TIME" ? "time" : "text"}
            inputMode={field.type === "NUMBER" ? "numeric" : undefined}
            maxLength={field.type === "TEXT" ? (field.max ?? 200) : undefined}
            placeholder={field.placeholder ?? undefined}
            value={text}
            onChange={(event) => onChange(event.target.value)}
            className={INPUT}
          />
        )}
      </Labelled>
    </div>
  );
}

interface Props {
  listingSlug: string;
  /** ISO times with offset, as quoted. */
  start: string;
  end: string;
  fields: BookingField[];
  defaults: { fullName: string; email: string };
  policies: string[];
  /** This page, to come back to after logging in again. */
  returnTo: string;
  changeDatesHref: string;
}

/** Checkout: the category's booking details, contact info, special requests and payment method. */
export function CheckoutForm({ listingSlug, start, end, fields, defaults, policies, returnTo, changeDatesHref }: Props) {
  const [answers, setAnswers] = useState<RawAnswers>({});
  const [contact, setContact] = useState<ContactDraft>({ fullName: defaults.fullName, dialCode: "+63", mobile: "", email: defaults.email });
  const [specialRequests, setSpecialRequests] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [server, setServer] = useState<(BookingSubmitState & { snapshot: unknown }) | null>(null);
  const [pending, startTransition] = useTransition();
  const alertRef = useRef<HTMLDivElement>(null);

  const checkedAnswers = checkAnswers(fields, answers);
  const checkedContact = checkContact(contact);
  const live = attempted ? { ...checkedAnswers.errors, ...checkedContact.errors } : {};
  const snapshot = JSON.stringify([answers, contact, specialRequests]);
  const serverAnswer = server && server.snapshot === snapshot ? server : null;
  const errors: Record<string, string> = { ...live, ...(serverAnswer?.fieldErrors ?? {}) };
  const liveCount = Object.keys(live).length;
  const formError = serverAnswer?.error ?? (liveCount > 0 ? `Please fix ${liveCount === 1 ? "the highlighted field" : "the highlighted fields"}.` : null);

  const setAnswer = (key: string, value: string | boolean) => setAnswers((current) => ({ ...current, [key]: value }));
  const setContactField = (key: keyof ContactDraft, value: string) => setContact((current) => ({ ...current, [key]: value }));

  const submit = () => {
    setAttempted(true);
    if (Object.keys(checkedAnswers.errors).length > 0 || !checkedContact.contact) {
      alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const input = {
      listing: listingSlug,
      start,
      end,
      contact: checkedContact.contact,
      details: checkedAnswers.details,
      specialRequests: specialRequests.trim() || null,
      paymentMethod: "PAY_AT_PICKUP" as const,
    };
    const sent = snapshot;
    startTransition(async () => {
      const result = await createBookingAction(input, returnTo);
      // Only reached on failure: success opens the booking's page.
      setServer({ ...result, snapshot: sent });
      alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-4"
    >
      <div ref={alertRef}>
        <FormAlert message={formError ?? undefined} link={serverAnswer?.datesProblem ? { href: changeDatesHref, label: "Change dates" } : undefined} />
      </div>

      {sectionsOf(fields).map((section) => (
        <section key={section.title} aria-label={section.title} className={SECTION}>
          <h2 className={H2}>{section.title}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {section.fields.map((field) => (
              <AnswerInput
                key={field.key}
                field={field}
                value={answers[field.key]}
                onChange={(value) => setAnswer(field.key, value)}
                error={errors[`details.${field.key}`]}
                required={isRequired(field, answers)}
              />
            ))}
          </div>
        </section>
      ))}

      <section aria-label="Contact info" className={SECTION}>
        <h2 className={H2}>Contact info</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Labelled id="contact-name" label="Full name" error={errors["contact.fullName"]}>
              <input
                id="contact-name"
                autoComplete="name"
                maxLength={100}
                value={contact.fullName}
                onChange={(event) => setContactField("fullName", event.target.value)}
                aria-invalid={errors["contact.fullName"] ? true : undefined}
                className={INPUT}
              />
            </Labelled>
          </div>
          <Labelled id="contact-mobile" label="Mobile number" error={errors["contact.phone"]}>
            <div className="flex gap-2">
              <select
                aria-label="Country code"
                value={contact.dialCode}
                onChange={(event) => setContactField("dialCode", event.target.value)}
                className={cn(SELECT, "w-24 shrink-0 px-2.5")}
              >
                {DIAL_CODES.map((item) => (
                  <option key={item.code} value={item.code} title={item.label}>
                    {item.code}
                  </option>
                ))}
              </select>
              <input
                id="contact-mobile"
                type="tel"
                autoComplete="tel-national"
                inputMode="tel"
                placeholder="917 123 4567"
                value={contact.mobile}
                onChange={(event) => setContactField("mobile", event.target.value)}
                aria-invalid={errors["contact.phone"] ? true : undefined}
                className={INPUT}
              />
            </div>
          </Labelled>
          <Labelled id="contact-email" label="Email" error={errors["contact.email"]} help="Your booking voucher is sent to this email.">
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              value={contact.email}
              onChange={(event) => setContactField("email", event.target.value)}
              aria-invalid={errors["contact.email"] ? true : undefined}
              className={INPUT}
            />
          </Labelled>
        </div>
      </section>

      <section aria-label="Special requests" className={SECTION}>
        <h2 className={H2}>Special requests</h2>
        <p className="mt-1 text-sm text-muted">Anything the owner should know. They&apos;ll do their best but can&apos;t guarantee it.</p>
        <textarea
          aria-label="Special requests"
          rows={3}
          maxLength={500}
          value={specialRequests}
          onChange={(event) => setSpecialRequests(event.target.value)}
          placeholder="Optional"
          className={cn(INPUT, "mt-3 h-auto py-2.5")}
        />
      </section>

      <section aria-label="Payment" className={SECTION}>
        <h2 className={H2}>How would you like to pay?</h2>
        <div role="radiogroup" aria-label="Payment method" className="mt-4 flex flex-col gap-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary bg-primary-soft p-4 ring-1 ring-primary">
            <input type="radio" name="paymentMethod" value="PAY_AT_PICKUP" defaultChecked className="mt-1 size-4 accent-[var(--color-navy)]" />
            <Banknote aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold text-ink">Pay the owner at pick-up</span>
              <span className="block text-sm text-muted">Nothing is charged now. Pay the total, plus any deposit, when you get the rental.</span>
            </span>
          </label>
          <div aria-disabled="true" className="flex items-start gap-3 rounded-xl border border-dashed border-line p-4 opacity-70">
            <CreditCard aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted" />
            <span>
              <span className="block text-sm font-semibold text-ink">Card, GCash or Maya</span>
              <span className="block text-sm text-muted">Online payment is coming soon.</span>
            </span>
          </div>
        </div>
      </section>

      {policies.length > 0 && (
        <section aria-label="Rental rules" className={SECTION}>
          <h2 className={H2}>The owner&apos;s rental rules</h2>
          <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink">
            {policies.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      <div className={SECTION}>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary px-8 text-lg font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-progress disabled:opacity-80"
        >
          {pending && <Loader2 aria-hidden="true" className="size-5 animate-spin" />}
          {pending ? "Sending request…" : "Request to book"}
        </button>
        <p className="mt-4 flex items-start gap-2 text-sm text-ink">
          <Lock aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-muted" />
          <span>
            By proceeding, I agree to the owner&apos;s rental rules and Rentivo&apos;s{" "}
            <Link href="/terms" className="text-primary underline hover:no-underline">
              Terms and Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-primary underline hover:no-underline">
              Privacy Policy
            </Link>
            . Nothing is charged now: the owner confirms your request and you&apos;ll get an email.
          </span>
        </p>
      </div>
    </form>
  );
}
