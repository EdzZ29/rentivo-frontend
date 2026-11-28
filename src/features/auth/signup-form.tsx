"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { signupAction, type AuthFormState } from "./actions";
import { Field, FieldError, FormAlert, SubmitButton } from "./form-parts";
import { ROLE_ICON } from "./login-form";
import { ACCOUNT_ROLES, ROLE_COPY, type AccountRole } from "./roles";

const ROLE_CARD =
  "flex h-full cursor-pointer flex-col gap-2 rounded-xl border border-line bg-surface p-3.5 transition-colors select-none hover:border-navy/30 peer-checked:border-navy peer-checked:bg-primary-soft/40 peer-checked:ring-1 peer-checked:ring-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary";


const asList = (value: string | string[] | undefined) => (Array.isArray(value) ? value : value ? [value] : []);

/** Sign-up as a renter and/or an owner. (Affiliates apply on the Affiliate program page.) */
export function SignupForm({ defaultRoles, next }: { defaultRoles: AccountRole[]; next: string | null }) {
  const [state, action] = useActionState<AuthFormState | undefined, FormData>(signupAction, undefined);
  const values = state?.values;
  const roles = values ? asList(values.roles) : defaultRoles;
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      <fieldset aria-describedby={errors.roles ? "roles-error" : "roles-hint"}>
        <legend className="text-sm font-semibold text-ink">How will you use Rentivo?</legend>
        <p id="roles-hint" className="mt-0.5 mb-2.5 text-xs text-muted">
          Pick one or more. You can always rent, whichever you choose.
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ACCOUNT_ROLES.map((role) => {
            const Icon = ROLE_ICON[role];
            return (
              <label key={role} className="group/role relative">
                <input
                  type="checkbox"
                  name="roles"
                  value={role}
                  defaultChecked={roles.includes(role)}
                  className="peer sr-only"
                />
                <span className={ROLE_CARD}>
                  <span className="flex items-center justify-between">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <Icon aria-hidden="true" className="size-[18px]" />
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex size-5 items-center justify-center rounded-full border border-line bg-surface text-white transition-colors group-has-checked/role:border-navy group-has-checked/role:bg-navy"
                    >
                      <Check className="size-3 opacity-0 group-has-checked/role:opacity-100" strokeWidth={3} />
                    </span>
                  </span>
                  <span className="text-sm font-bold text-ink">{ROLE_COPY[role].title}</span>
                  <span className="text-xs leading-snug text-muted">{ROLE_COPY[role].description}</span>
                </span>
              </label>
            );
          })}
        </div>
        <FieldError id="roles-error" message={errors.roles} />
      </fieldset>

      <FormAlert message={state?.error} />

      <Field
        label="Full name"
        name="fullName"
        autoComplete="name"
        required
        minLength={2}
        maxLength={100}
        placeholder="Juan dela Cruz"
        defaultValue={(values?.fullName as string | undefined) ?? ""}
        error={errors.fullName}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        placeholder="you@example.com"
        defaultValue={(values?.email as string | undefined) ?? ""}
        error={errors.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={128}
        hint="At least 8 characters, with a letter and a number."
        error={errors.password}
      />

      <SubmitButton pendingLabel="Creating your account…">Create account</SubmitButton>
    </form>
  );
}
