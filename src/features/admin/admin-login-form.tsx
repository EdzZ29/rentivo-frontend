"use client";

import { useActionState } from "react";
import { adminLoginAction, type AuthFormState } from "@/features/auth/actions";
import { Field, FormAlert, SubmitButton } from "@/features/auth/form-parts";

/** Email and password sign-in for administrators. */
export function AdminLoginForm() {
  const [state, action] = useActionState<AuthFormState | undefined, FormData>(adminLoginAction, undefined);
  const email = (state?.values?.email as string | undefined) ?? "";

  return (
    <form action={action} className="flex flex-col gap-5">
      <FormAlert message={state?.error} />
      <Field
        label="Admin email"
        name="email"
        type="email"
        autoComplete="username"
        required
        maxLength={254}
        defaultValue={email}
        key={`email-${email}`}
      />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
      <SubmitButton pendingLabel="Signing in…">Sign in to admin</SubmitButton>
    </form>
  );
}
