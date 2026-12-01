"use client";

import { useActionState } from "react";
import { ownerSignupAction, signupAction, type AuthFormState } from "./actions";
import { Field, FormAlert, SubmitButton } from "./form-parts";
import type { Audience } from "./roles";

const ACTIONS = { renter: signupAction, owner: ownerSignupAction } as const;

/** Sign up as a renter (/signup) or an owner (/owner/signup). Affiliates apply on /affiliates. */
export function SignupForm({ audience, next }: { audience: Audience; next: string | null }) {
  const [state, action] = useActionState<AuthFormState | undefined, FormData>(ACTIONS[audience], undefined);
  const values = state?.values;
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      <FormAlert
        message={state?.error}
        link={state?.wrongDoor ? { href: state.wrongDoor.href, label: state.wrongDoor.label } : undefined}
      />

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

      <SubmitButton pendingLabel="Creating your account…">
        {audience === "owner" ? "Create owner account" : "Create account"}
      </SubmitButton>
    </form>
  );
}
