"use client";

import { useEffect, useId, useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { Loader2, LocateFixed, Plus, Send, Trash2, X } from "lucide-react";
import type { Category, CategoryAttribute, FeeChargeType } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { FieldError, FormAlert, INPUT } from "@/features/auth/form-parts";
import { saveListingAction } from "./actions";
import {
  MAX_FEES,
  MAX_POLICIES,
  PRICE_UNITS,
  SUGGESTED_RULES,
  attributeDefinitions,
  parseCoordinatePair,
  toListingInput,
  type DraftErrors,
  type DurationDraft,
  type ListingDraft,
  type PriceUnitKey,
} from "./listing-model";

const SELECT = cn(INPUT, "appearance-none pr-9 bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")] bg-[position:right_0.75rem_center] bg-no-repeat");
const LABEL = "mb-1.5 block text-sm font-semibold text-ink";
const HINT = "mt-1.5 text-xs text-muted";
const SMALL_BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:border-input hover:bg-subtle disabled:opacity-50";
const ICON_BUTTON =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700";

const UNIT_LABEL: Record<PriceUnitKey, string> = { hour: "Per hour", day: "Per day", week: "Per week", month: "Per month" };
const CHARGE_LABEL: Record<FeeChargeType, string> = { ONE_TIME: "Once per booking", PER_UNIT: "Per hour/day booked" };

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <h2 id={id} className="text-lg font-bold text-navy">
        {title}
      </h2>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}

function TextInput({
  label,
  value,
  onChange,
  error,
  hint,
  optional,
  className,
  ...props
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
} & Omit<ComponentProps<"input">, "value" | "onChange" | "className">) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={INPUT}
        {...props}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className={HINT}>
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function MoneyInput({ label, value, onChange, error, hint }: { label: string; value: string; onChange: (value: string) => void; error?: string; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-muted">
          ₱
        </span>
        <input
          id={id}
          inputMode="decimal"
          placeholder="0"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(INPUT, "pl-8")}
        />
      </div>
      {hint && !error && <p className={HINT}>{hint}</p>}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function DurationInput({ label, value, onChange, error, hint }: { label: string; value: DurationDraft; onChange: (value: DurationDraft) => void; error?: string; hint: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label} <span className="font-normal text-muted">(optional)</span>
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          inputMode="numeric"
          placeholder="No limit"
          value={value.value}
          onChange={(event) => onChange({ ...value, value: event.target.value })}
          aria-invalid={error ? true : undefined}
          className={INPUT}
        />
        <select
          aria-label={`${label} unit`}
          value={value.unit}
          onChange={(event) => onChange({ ...value, unit: event.target.value as DurationDraft["unit"] })}
          className={cn(SELECT, "w-32 shrink-0")}
        >
          <option value="hours">hours</option>
          <option value="days">days</option>
        </select>
      </div>
      {!error && <p className={HINT}>{hint}</p>}
      <FieldError message={error} />
    </div>
  );
}

function AttributeInput({
  definition,
  value,
  onChange,
  error,
}: {
  definition: CategoryAttribute;
  value: ListingDraft["attributes"][string] | undefined;
  onChange: (value: ListingDraft["attributes"][string]) => void;
  error?: string;
}) {
  const id = useId();
  // "Seats (seats)" reads oddly: only add the unit when the label doesn't already say it.
  const label =
    definition.unit && !definition.label.toLowerCase().includes(definition.unit.toLowerCase())
      ? `${definition.label} (${definition.unit})`
      : definition.label;
  switch (definition.type) {
    case "BOOLEAN":
      return (
        <label className="flex cursor-pointer items-center gap-2.5 self-end pb-3 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
            className="size-4 accent-[var(--color-navy)]"
          />
          {definition.label}
        </label>
      );
    case "SINGLE_SELECT":
      return (
        <div>
          <label htmlFor={id} className={LABEL}>
            {label}
          </label>
          <select id={id} value={typeof value === "string" ? value : ""} onChange={(event) => onChange(event.target.value)} className={SELECT}>
            <option value="">Not specified</option>
            {(definition.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={error} />
        </div>
      );
    case "MULTI_SELECT": {
      const selected = Array.isArray(value) ? value : [];
      return (
        <fieldset className="sm:col-span-2">
          <legend className={LABEL}>{label}</legend>
          <div className="flex flex-wrap gap-2">
            {(definition.options ?? []).map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary-soft"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(option.value)}
                  onChange={(event) =>
                    onChange(event.target.checked ? [...selected, option.value] : selected.filter((item) => item !== option.value))
                  }
                  className="size-3.5 accent-[var(--color-navy)]"
                />
                {option.label}
              </label>
            ))}
          </div>
          <FieldError message={error} />
        </fieldset>
      );
    }
    default:
      return (
        <TextInput
          label={label}
          value={typeof value === "string" ? value : ""}
          onChange={onChange}
          error={error}
          inputMode={definition.type === "NUMBER" ? "decimal" : undefined}
          maxLength={definition.type === "TEXT" ? 120 : undefined}
          optional
        />
      );
  }
}

interface Props {
  categories: Category[];
  initial: ListingDraft;
  /** Set when editing a saved listing. */
  listingId: string | null;
}

/** Create or edit a listing: what it is, where, pricing, and the rental rules. */
export function ListingForm({ categories, initial, listingId }: Props) {
  const [draft, setDraft] = useState<ListingDraft>(initial);
  /** After the first submit, errors follow the values as the owner fixes them. */
  const [attempted, setAttempted] = useState(false);
  /** The API's answer to the last save, shown until the owner changes something. */
  const [server, setServer] = useState<{ draft: ListingDraft; error: string; fieldErrors: DraftErrors } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [locating, setLocating] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);

  const category = categories.find((item) => item.slug === draft.categorySlug);
  const definitions = attributeDefinitions(categories, draft.categorySlug, draft.subcategorySlug);
  const set = <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const liveErrors: DraftErrors = attempted ? toListingInput(draft, definitions, true).errors : {};
  const serverAnswer = server?.draft === draft ? server : null;
  const errors: DraftErrors = {
    ...liveErrors,
    ...(serverAnswer?.fieldErrors ?? {}),
    ...(locationError && !liveErrors.latitude ? { latitude: locationError } : {}),
  };
  const liveCount = Object.keys(liveErrors).length;
  const formError =
    serverAnswer?.error ?? (liveCount > 0 ? `Please fix ${liveCount === 1 ? "the highlighted field" : "the highlighted fields"}.` : null);

  useEffect(() => {
    if (server) alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [server]);

  const submit = (submitForReview: boolean) => {
    setAttempted(true);
    const { input } = toListingInput(draft, definitions, submitForReview);
    if (!input) {
      alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const sent = draft;
    startTransition(async () => {
      const result = await saveListingAction(listingId, input);
      // Only reached on failure: success redirects to the listings page.
      setServer({ draft: sent, error: result.error ?? "Something went wrong. Please try again.", fieldErrors: result.fieldErrors ?? {} });
    });
  };

  const locateMe = () => {
    if (!("geolocation" in navigator)) {
      setLocationError("Your browser can't share its location. Enter the coordinates instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setDraft((current) => ({
          ...current,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setLocationError(null);
      },
      () => {
        setLocating(false);
        setLocationError("We couldn't get your location. Allow location access, or enter the coordinates.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const setCoordinate = (key: "latitude" | "longitude", value: string) => {
    setLocationError(null);
    const pair = parseCoordinatePair(value);
    if (pair) setDraft((current) => ({ ...current, ...pair }));
    else set(key, value);
  };

  const unusedSuggestions = SUGGESTED_RULES.filter((rule) => !draft.policies.includes(rule));

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(true);
      }}
      className="flex flex-col gap-6"
    >
      <div ref={alertRef}>
        <FormAlert message={formError ?? undefined} />
      </div>

      <Section title="What are you renting?" description="The category decides where renters find it and which details they see.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className={LABEL}>
              Category
            </label>
            <select
              id="category"
              value={draft.categorySlug}
              onChange={(event) => setDraft((current) => ({ ...current, categorySlug: event.target.value, subcategorySlug: "", attributes: {} }))}
              aria-invalid={errors.categorySlug ? true : undefined}
              className={SELECT}
            >
              <option value="">Choose a category</option>
              {categories.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.categorySlug} />
          </div>
          {category && category.subcategories.length > 0 && (
            <div>
              <label htmlFor="subcategory" className={LABEL}>
                Type <span className="font-normal text-muted">(optional)</span>
              </label>
              <select
                id="subcategory"
                value={draft.subcategorySlug}
                onChange={(event) => set("subcategorySlug", event.target.value)}
                className={SELECT}
              >
                <option value="">Any {category.name.toLowerCase()}</option>
                {category.subcategories.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.subcategorySlug} />
            </div>
          )}
        </div>
        {definitions.length > 0 && (
          <div className="grid gap-5 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-3">
            {definitions.map((definition) => (
              <AttributeInput
                key={definition.key}
                definition={definition}
                value={draft.attributes[definition.key]}
                onChange={(value) => setDraft((current) => ({ ...current, attributes: { ...current.attributes, [definition.key]: value } }))}
                error={errors[`attributes.${definition.key}`]}
              />
            ))}
          </div>
        )}
      </Section>

      <Section title="Details" description="A clear title and description help renters choose you.">
        <TextInput
          label="Title"
          value={draft.title}
          onChange={(value) => set("title", value)}
          error={errors.title}
          maxLength={120}
          placeholder="Toyota Vios 1.3 XLE 2022"
          hint="What it is, with the brand, model or size."
        />
        <div>
          <label htmlFor="description" className={LABEL}>
            Description
          </label>
          <textarea
            id="description"
            rows={6}
            maxLength={4000}
            value={draft.description}
            onChange={(event) => set("description", event.target.value)}
            aria-invalid={errors.description ? true : undefined}
            placeholder="Condition, what's included, and anything renters should know."
            className={cn(INPUT, "h-auto py-2.5")}
          />
          <div className="flex justify-between gap-3">
            <FieldError message={errors.description} />
            <p className="mt-1.5 ml-auto text-xs text-muted">{draft.description.trim().length} / 4,000</p>
          </div>
        </div>
        <TextInput
          label="Units available"
          value={draft.unitsAvailable}
          onChange={(value) => set("unitsAvailable", value)}
          error={errors.unitsAvailable}
          inputMode="numeric"
          className="sm:max-w-48"
          hint="How many identical ones you rent out."
        />
      </Section>

      <Section title="Location" description="Where renters pick it up. Public pages only show the approximate area.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label="City" value={draft.city} onChange={(value) => set("city", value)} error={errors.city} maxLength={80} placeholder="Cebu City" />
          <TextInput
            label="Barangay or area"
            value={draft.area}
            onChange={(value) => set("area", value)}
            error={errors.area}
            maxLength={80}
            placeholder="Lahug"
          />
          <TextInput
            label="Latitude"
            value={draft.latitude}
            onChange={(value) => setCoordinate("latitude", value)}
            error={errors.latitude}
            inputMode="decimal"
            placeholder="10.3330"
          />
          <TextInput
            label="Longitude"
            value={draft.longitude}
            onChange={(value) => setCoordinate("longitude", value)}
            error={errors.longitude}
            inputMode="decimal"
            placeholder="123.8970"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={locateMe} disabled={locating} className={SMALL_BUTTON}>
            {locating ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <LocateFixed aria-hidden="true" className="size-4" />}
            {locating ? "Finding you…" : "Use my current location"}
          </button>
          <p className="text-xs text-muted">Or in Google Maps, right-click the pick-up spot, copy the numbers and paste them here.</p>
        </div>
      </Section>

      <Section title="Pricing" description="Set at least one price. Renters pay these plus any fees below.">
        <FieldError message={errors.prices} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRICE_UNITS.map((unit) => (
            <MoneyInput
              key={unit}
              label={UNIT_LABEL[unit]}
              value={draft.prices[unit]}
              onChange={(value) => set("prices", { ...draft.prices, [unit]: value })}
              error={errors[`prices.${unit}`]}
            />
          ))}
        </div>
        <div className="sm:max-w-xs">
          <MoneyInput
            label="Security deposit (optional)"
            value={draft.deposit}
            onChange={(value) => set("deposit", value)}
            error={errors.deposit}
            hint="Refunded when the rental ends without damage."
          />
        </div>

        <div className="border-t border-line pt-5">
          <h3 className="text-sm font-bold text-ink">Additional fees</h3>
          <p className="mt-0.5 text-sm text-muted">For example delivery, cleaning, or a driver.</p>
          <FieldError message={errors.fees} />
          <ul className="mt-4 flex flex-col gap-4">
            {draft.fees.map((fee, index) => (
              <li key={index} className="grid gap-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
                <TextInput
                  label="Fee name"
                  value={fee.name}
                  onChange={(value) => set("fees", draft.fees.map((item, i) => (i === index ? { ...item, name: value } : item)))}
                  error={errors[`fees.${index}.name`]}
                  maxLength={60}
                  placeholder="Delivery within the city"
                />
                <MoneyInput
                  label="Amount"
                  value={fee.amount}
                  onChange={(value) => set("fees", draft.fees.map((item, i) => (i === index ? { ...item, amount: value } : item)))}
                  error={errors[`fees.${index}.amount`]}
                />
                <div>
                  <label htmlFor={`fee-${index}-type`} className={LABEL}>
                    Charged
                  </label>
                  <select
                    id={`fee-${index}-type`}
                    value={fee.chargeType}
                    onChange={(event) =>
                      set("fees", draft.fees.map((item, i) => (i === index ? { ...item, chargeType: event.target.value as FeeChargeType } : item)))
                    }
                    className={SELECT}
                  >
                    {(Object.keys(CHARGE_LABEL) as FeeChargeType[]).map((type) => (
                      <option key={type} value={type}>
                        {CHARGE_LABEL[type]}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => set("fees", draft.fees.filter((_, i) => i !== index))}
                  aria-label={`Remove fee ${fee.name || index + 1}`}
                  className={cn(ICON_BUTTON, "sm:mt-[1.625rem]")}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={draft.fees.length >= MAX_FEES}
            onClick={() => set("fees", [...draft.fees, { name: "", amount: "", chargeType: "ONE_TIME" }])}
            className={cn(SMALL_BUTTON, "mt-4")}
          >
            <Plus aria-hidden="true" className="size-4" /> Add a fee
          </button>
        </div>
      </Section>

      <Section title="Rental rules" description="Your rules for renting it. Renters see them before they book.">
        <div className="grid gap-5 sm:grid-cols-2">
          <DurationInput
            label="Shortest rental"
            value={draft.minDuration}
            onChange={(value) => set("minDuration", value)}
            error={errors.minDurationHours}
            hint="Leave empty for no minimum."
          />
          <DurationInput
            label="Longest rental"
            value={draft.maxDuration}
            onChange={(value) => set("maxDuration", value)}
            error={errors.maxDurationHours}
            hint="Leave empty for no maximum."
          />
        </div>

        <div className="border-t border-line pt-5">
          <h3 className="text-sm font-bold text-ink">Rules</h3>
          <FieldError message={errors.policies} />
          <ol className="mt-3 flex flex-col gap-3">
            {draft.policies.map((rule, index) => (
              <li key={index} className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-3 w-5 shrink-0 text-right text-sm font-semibold text-muted">
                  {index + 1}.
                </span>
                <div className="min-w-0 flex-1">
                  <input
                    aria-label={`Rule ${index + 1}`}
                    value={rule}
                    maxLength={300}
                    onChange={(event) => set("policies", draft.policies.map((item, i) => (i === index ? event.target.value : item)))}
                    aria-invalid={errors[`policies.${index}`] ? true : undefined}
                    placeholder="Write a rule"
                    className={INPUT}
                  />
                  <FieldError message={errors[`policies.${index}`]} />
                </div>
                <button
                  type="button"
                  onClick={() => set("policies", draft.policies.filter((_, i) => i !== index))}
                  aria-label={`Remove rule ${index + 1}`}
                  className={ICON_BUTTON}
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={draft.policies.length >= MAX_POLICIES}
            onClick={() => set("policies", [...draft.policies, ""])}
            className={cn(SMALL_BUTTON, "mt-3")}
          >
            <Plus aria-hidden="true" className="size-4" /> Add a rule
          </button>
          {unusedSuggestions.length > 0 && draft.policies.length < MAX_POLICIES && (
            <div className="mt-5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">Common rules</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {unusedSuggestions.map((rule) => (
                  <button
                    key={rule}
                    type="button"
                    onClick={() => set("policies", [...draft.policies.filter((item) => item.trim() !== ""), rule])}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-input px-3 py-1.5 text-left text-sm text-ink hover:border-primary hover:bg-primary-soft"
                  >
                    <Plus aria-hidden="true" className="size-3.5 shrink-0 text-primary" /> {rule}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-card)] sm:border">
        <p className="mr-auto text-xs text-muted">Rentivo reviews new listings before they go public.</p>
        <button
          type="button"
          onClick={() => submit(false)}
          disabled={pending}
          className="inline-flex h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-semibold text-ink hover:bg-subtle disabled:opacity-60"
        >
          Save draft
        </button>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white hover:bg-primary disabled:cursor-progress disabled:opacity-80"
        >
          {pending ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <Send aria-hidden="true" className="size-4" />}
          {pending ? "Saving…" : "Submit for review"}
        </button>
      </div>
    </form>
  );
}
