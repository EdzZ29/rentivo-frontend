"use client";

import { useActionState, useState } from "react";
import { Building2, FileText, User } from "lucide-react";
import type { OwnerProfile, ProviderType } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Field, FieldError, FormAlert, INPUT, SubmitButton } from "@/features/auth/form-parts";
import { savePartnerSetupAction, type PartnerSetupState } from "./actions";

/** A plan as the form shows it (labels computed on the server; never a commission rate). */
export interface PlanChoice {
  code: string;
  name: string;
  tagline: string;
  price: string;
  commission: string;
  recommended: boolean;
  free: boolean;
}

interface Props {
  profile: OwnerProfile | null;
  /** Open plans to choose from; empty when the owner already has a plan. */
  plans: PlanChoice[];
  /** The owner's current plan, when they already joined one. */
  currentPlan: PlanChoice | null;
  preselectedPlan: string | null;
  email: string;
}

const TYPES: { value: ProviderType; label: string; text: string; icon: typeof User }[] = [
  { value: "INDIVIDUAL", label: "Individual", text: "You rent out your own things.", icon: User },
  { value: "BUSINESS", label: "Business", text: "A shop, company or rental business.", icon: Building2 },
];

const LEGEND = "mb-1 text-base font-bold text-navy";
const CHOICE =
  "flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-input has-checked:border-primary has-checked:bg-primary-soft has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary";

/** Partner setup on the owner dashboard: profile renters see, plan, and the commission and contract terms. */
export function PartnerSetupForm({ profile, plans, currentPlan, preselectedPlan, email }: Props) {
  const [state, action] = useActionState<PartnerSetupState | undefined, FormData>(savePartnerSetupAction, undefined);
  const values = state?.values;
  const errors = state?.fieldErrors ?? {};
  const joining = currentPlan === null;
  const initialPlan =
    values?.planCode ??
    plans.find((plan) => plan.code === preselectedPlan)?.code ??
    plans.find((plan) => plan.recommended)?.code ??
    plans[0]?.code ??
    "";
  const [planCode, setPlanCode] = useState(initialPlan);
  const chosen = plans.find((plan) => plan.code === planCode);
  const type = values?.type ?? profile?.type ?? "INDIVIDUAL";

  return (
    <form action={action} className="flex flex-col gap-8">
      <input type="hidden" name="joining" value={joining ? "true" : "false"} />
      <FormAlert message={state?.error} />

      <fieldset className="flex flex-col gap-5">
        <legend className={LEGEND}>1. Your owner profile</legend>
        <p className="text-sm text-muted">This is what renters see on your listings.</p>
        <div role="radiogroup" aria-label="Account type" className="grid gap-3 sm:grid-cols-2">
          {TYPES.map((item) => (
            <label key={item.value} className={CHOICE}>
              <input type="radio" name="type" value={item.value} defaultChecked={type === item.value} className="sr-only" />
              <item.icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
              <span>
                <span className="block text-sm font-semibold text-ink">{item.label}</span>
                <span className="block text-sm text-muted">{item.text}</span>
              </span>
            </label>
          ))}
        </div>
        <FieldError message={errors.type} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Display name"
            name="displayName"
            required
            minLength={2}
            maxLength={100}
            placeholder="Juan's Car Rentals"
            hint="Your name or your business name."
            defaultValue={values?.displayName ?? profile?.displayName ?? ""}
            error={errors.displayName}
          />
          <Field
            label="City"
            name="city"
            required
            minLength={2}
            maxLength={80}
            placeholder="Cebu City"
            autoComplete="address-level2"
            defaultValue={values?.city ?? profile?.city ?? ""}
            error={errors.city}
          />
        </div>
        <div>
          <label htmlFor="bio" className="mb-1.5 block text-sm font-semibold text-ink">
            About you <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="bio"
            name="bio"
            rows={3}
            maxLength={500}
            placeholder="What you rent out, and why renters can count on you."
            defaultValue={values?.bio ?? profile?.bio ?? ""}
            aria-invalid={errors.bio ? true : undefined}
            className={cn(INPUT, "h-auto py-2.5")}
          />
          <FieldError message={errors.bio} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className={LEGEND}>2. Your partner plan</legend>
        {currentPlan ? (
          <div className="rounded-xl border border-line bg-subtle/60 p-4 text-sm">
            <p className="font-semibold text-ink">
              {currentPlan.name} · {currentPlan.price}
            </p>
            <p className="mt-1 text-muted">
              {currentPlan.commission}. To change your plan, contact Rentivo: plans are set in your partner agreement.
            </p>
          </div>
        ) : (
          <>
            <div role="radiogroup" aria-label="Partner plan" className="grid gap-3 lg:grid-cols-3">
              {plans.map((plan) => (
                <label key={plan.code} className={CHOICE}>
                  <input
                    type="radio"
                    name="planCode"
                    value={plan.code}
                    checked={planCode === plan.code}
                    onChange={() => setPlanCode(plan.code)}
                    className="sr-only"
                  />
                  <span>
                    <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-navy">
                      {plan.name}
                      {plan.recommended && (
                        <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">Popular</span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted">{plan.tagline}</span>
                    <span className="mt-2 block text-sm font-semibold text-ink">{plan.price}</span>
                    <span className="block text-xs text-muted">{plan.commission}</span>
                  </span>
                </label>
              ))}
            </div>
            <FieldError message={errors.planCode} />

            <section aria-labelledby="terms-title" className="rounded-xl border border-primary/20 bg-primary-soft p-4 text-sm text-navy">
              <h3 id="terms-title" className="flex items-center gap-2 font-bold">
                <FileText aria-hidden="true" className="size-4" />
                Commission and partner agreement
              </h3>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
                <li>Rentivo charges a commission on every completed booking. Listing your rentals has no commission.</li>
                <li>
                  Your commission rate{chosen?.free ? " is" : " and monthly fee are"} set out in your partner agreement (contract).
                  Rentivo emails it to <strong className="font-semibold">{email}</strong>, and your plan starts once it is signed.
                </li>
              </ul>
              <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-ink">
                <input
                  type="checkbox"
                  name="acceptPartnerTerms"
                  value="true"
                  required
                  aria-invalid={errors.acceptPartnerTerms ? true : undefined}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--color-navy)]"
                />
                <span>
                  I understand that Rentivo charges a commission on every completed booking, and that my plan and
                  commission rate are set out in a partner agreement (contract) that I sign before my plan starts.
                </span>
              </label>
              <FieldError message={errors.acceptPartnerTerms} />
            </section>
          </>
        )}
      </fieldset>

      <div className="sm:max-w-xs">
        <SubmitButton pendingLabel="Saving…">{joining ? "Become a partner" : "Save profile"}</SubmitButton>
      </div>
    </form>
  );
}
