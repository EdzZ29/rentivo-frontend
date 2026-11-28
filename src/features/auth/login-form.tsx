"use client";

import { useActionState } from "react";
import { Building2, KeyRound, type LucideIcon } from "lucide-react";
import { loginAction, type AuthFormState } from "./actions";
import { Field, FormAlert, SubmitButton } from "./form-parts";
import { ACCOUNT_ROLES, ROLE_COPY, type AccountRole } from "./roles";

export const ROLE_ICON: Record<AccountRole, LucideIcon> = { renter: KeyRound, owner: Building2 };

const SEGMENT =
  "flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-muted transition-colors select-none hover:text-ink peer-checked:bg-surface peer-checked:text-navy peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary";

/** Log in as a renter or an owner. The server checks the account holds the role. */
export function LoginForm({ defaultRole, next }: { defaultRole: AccountRole; next: string | null }) {
  const [state, action] = useActionState<AuthFormState | undefined, FormData>(loginAction, undefined);
  const role = (state?.values?.role as AccountRole | undefined) ?? defaultRole;
  const email = (state?.values?.email as string | undefined) ?? "";

  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Log in as</legend>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
          {ACCOUNT_ROLES.map((value) => {
            const Icon = ROLE_ICON[value];
            return (
              <label key={value} className="relative">
                <input type="radio" name="role" value={value} defaultChecked={value === role} className="peer sr-only" />
                <span className={SEGMENT}>
                  <Icon aria-hidden="true" className="size-4" />
                  {ROLE_COPY[value].label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <FormAlert message={state?.error} />

      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        defaultValue={email}
        key={`email-${email}`}
        placeholder="you@example.com"
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        maxLength={128}
      />

      <SubmitButton pendingLabel="Logging in…">Log in</SubmitButton>
    </form>
  );
}
