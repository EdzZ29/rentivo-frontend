"use client";

import { useActionState } from "react";
import { applyAffiliateAction, type AuthFormState } from "@/features/auth/actions";
import { Field, FieldError, FormAlert, SubmitButton } from "@/features/auth/form-parts";
import { PROMOTIONAL_CHANNELS } from "@/features/auth/roles";

const CHIP =
  "inline-flex h-10 cursor-pointer items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors select-none peer-[:not(:checked)]:hover:bg-subtle peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary";

const asList = (value: string | string[] | undefined) => (Array.isArray(value) ? value : value ? [value] : []);

/** Affiliate application for the signed-in user: promotional channels and an optional link. */
export function AffiliateApplicationForm() {
  const [state, action] = useActionState<AuthFormState | undefined, FormData>(applyAffiliateAction, undefined);
  const channels = asList(state?.values?.channels);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5">
      <FormAlert message={state?.error} />

      <fieldset aria-describedby={errors.channels ? "channels-error" : "channels-hint"}>
        <legend className="text-sm font-semibold text-ink">Where will you promote Rentivo?</legend>
        <p id="channels-hint" className="mt-0.5 mb-3 text-xs text-muted">
          Pick every channel you&apos;ll use.
        </p>
        <div className="flex flex-wrap gap-2">
          {PROMOTIONAL_CHANNELS.map((channel) => (
            <label key={channel.value} className="relative">
              <input
                type="checkbox"
                name="channels"
                value={channel.value}
                defaultChecked={channels.includes(channel.value)}
                className="peer sr-only"
              />
              <span className={CHIP}>{channel.label}</span>
            </label>
          ))}
        </div>
        <FieldError id="channels-error" message={errors.channels} />
      </fieldset>

      <Field
        label="Website or social profile (optional)"
        name="websiteUrl"
        type="url"
        inputMode="url"
        maxLength={500}
        placeholder="https://instagram.com/yourhandle"
        defaultValue={(state?.values?.websiteUrl as string | undefined) ?? ""}
        error={errors.websiteUrl}
      />

      <SubmitButton pendingLabel="Submitting…">Submit application</SubmitButton>
    </form>
  );
}
