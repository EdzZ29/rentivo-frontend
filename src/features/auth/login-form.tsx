"use client";

import { useActionState } from "react";
import { loginAction, ownerLoginAction, type AuthFormState } from "./actions";
import { Field, FormAlert, SubmitButton } from "./form-parts";
import type { Audience } from "./roles";

const ACTIONS = { renter: loginAction, owner: ownerLoginAction } as const;

/**
 * Log in on the renter page (/login) or the owner page (/owner/login). The server refuses
 * accounts that belong on another page and links to it.
 */
export function LoginForm({ audience, next }: { audience: Audience; next: string | null }) {
  const [state, action] = useActionState<AuthFormState | undefined, FormData>(ACTIONS[audience], undefined);
  const email = (state?.values?.email as string | undefined) ?? "";

  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      <FormAlert
        message={state?.wrongDoor?.message ?? state?.error}
        link={state?.wrongDoor ? { href: state.wrongDoor.href, label: state.wrongDoor.label } : undefined}
      />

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

      <SubmitButton pendingLabel="Logging in…">{audience === "owner" ? "Log in as owner" : "Log in"}</SubmitButton>
    </form>
  );
}
