"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiRequest } from "@/lib/api/client";
import { isApiError, type ApiError } from "@/lib/api/errors";
import type { OwnerListing, OwnerListingInput, ProviderType } from "@/lib/api/types";
import { AUTH_ROUTES, OWNER_ROUTES } from "@/features/auth/roles";
import { accessToken } from "@/services/owner";

const GENERIC_ERROR = "Something went wrong on our side. Please try again in a moment.";
const CHECK_FIELDS = "Please check the highlighted fields.";

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/** The signed-in owner's token, or a trip to the owner login. */
async function tokenOrLogin(next: string): Promise<string> {
  const token = await accessToken();
  if (!token) redirect(`${AUTH_ROUTES.owner.login}?next=${encodeURIComponent(next)}`);
  return token;
}

/** API field errors keyed by their field path (first message per field). */
function fieldErrorsOf(error: ApiError, messages: Record<string, string> = {}): Record<string, string> {
  const result: Record<string, string> = {};
  for (const item of error.fieldErrors) {
    if (!result[item.field]) result[item.field] = messages[item.field] ?? item.message;
  }
  return result;
}

function messageOf(error: unknown): string {
  if (!isApiError(error)) return GENERIC_ERROR;
  if (error.code === "VALIDATION_ERROR") return CHECK_FIELDS;
  if (error.status === 401) return "Your session ended. Please log in again.";
  if (error.status === 403 || error.status === 409) return error.detail ?? GENERIC_ERROR;
  return GENERIC_ERROR;
}

// --- Partner setup ---------------------------------------------------------------------------

export interface PartnerSetupState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
}

const PROFILE_MESSAGES: Record<string, string> = {
  type: "Choose individual or business.",
  displayName: "Enter the name renters will see (2 to 100 characters).",
  city: "Enter your city (2 to 80 characters).",
  bio: "Keep the introduction to 500 characters.",
  planCode: "That plan isn't open right now. Choose another plan.",
  acceptPartnerTerms: "Accept the commission and partner agreement terms to become a partner.",
};

/**
 * The dashboard's partner form: saves the owner profile and, the first time, joins the chosen plan
 * after the owner accepts the commission and contract terms (Rentivo then emails the agreement).
 */
export async function savePartnerSetupAction(
  _previous: PartnerSetupState | undefined,
  form: FormData,
): Promise<PartnerSetupState> {
  const values = {
    type: text(form, "type"),
    displayName: text(form, "displayName"),
    city: text(form, "city"),
    bio: text(form, "bio"),
    planCode: text(form, "planCode"),
  };
  const joining = form.get("joining") === "true";
  const accepted = form.get("acceptPartnerTerms") === "true";

  const fieldErrors: Record<string, string> = {};
  if (values.type !== "INDIVIDUAL" && values.type !== "BUSINESS") fieldErrors.type = PROFILE_MESSAGES.type;
  if (values.displayName.length < 2 || values.displayName.length > 100) fieldErrors.displayName = PROFILE_MESSAGES.displayName;
  if (values.city.length < 2 || values.city.length > 80) fieldErrors.city = PROFILE_MESSAGES.city;
  if (values.bio.length > 500) fieldErrors.bio = PROFILE_MESSAGES.bio;
  if (joining && !values.planCode) fieldErrors.planCode = "Choose a plan.";
  if (joining && !accepted) fieldErrors.acceptPartnerTerms = PROFILE_MESSAGES.acceptPartnerTerms;
  if (Object.keys(fieldErrors).length > 0) return { error: CHECK_FIELDS, fieldErrors, values };

  const token = await tokenOrLogin(OWNER_ROUTES.setup);
  try {
    await apiRequest("owner/profile", {
      method: "PUT",
      accessToken: token,
      quietClientErrors: true,
      body: {
        type: values.type as ProviderType,
        displayName: values.displayName,
        city: values.city,
        bio: values.bio || null,
      },
    });
    if (joining) {
      await apiRequest("partner-subscriptions/me", {
        method: "POST",
        accessToken: token,
        quietClientErrors: true,
        body: { planCode: values.planCode, acceptPartnerTerms: true },
      }).catch((error: unknown) => {
        // Already on a plan (e.g. a second tab): nothing more to do.
        if (isApiError(error) && error.code === "PARTNER_SUBSCRIPTION_EXISTS") return;
        throw error;
      });
    }
  } catch (error) {
    return {
      error: messageOf(error),
      fieldErrors: isApiError(error) ? fieldErrorsOf(error, PROFILE_MESSAGES) : undefined,
      values,
    };
  }

  revalidatePath("/owner", "layout");
  redirect(`${OWNER_ROUTES.dashboard}?setup=${joining ? "joined" : "saved"}`);
}

// --- Listings --------------------------------------------------------------------------------

export interface ListingSaveState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

/** Creates (no `id`) or replaces a listing, then returns to the listings page. */
export async function saveListingAction(id: string | null, input: OwnerListingInput): Promise<ListingSaveState> {
  const token = await tokenOrLogin(id ? OWNER_ROUTES.editListing(id) : OWNER_ROUTES.newListing);
  let saved: OwnerListing;
  try {
    saved = await apiRequest<OwnerListing>(id ? `owner/listings/${encodeURIComponent(id)}` : "owner/listings", {
      method: id ? "PUT" : "POST",
      accessToken: token,
      quietClientErrors: true,
      body: input,
    });
  } catch (error) {
    if (isApiError(error) && error.code === "OWNER_PROFILE_NOT_FOUND") {
      return { error: "Complete the partner setup (your owner profile) before adding listings." };
    }
    return { error: messageOf(error), fieldErrors: isApiError(error) ? fieldErrorsOf(error) : undefined };
  }
  revalidatePath("/owner", "layout");
  redirect(`${OWNER_ROUTES.listings}?saved=${saved.status === "PENDING_REVIEW" ? "submitted" : "draft"}`);
}

/** Deletes a draft or pending listing (form field `id`). */
export async function deleteListingAction(form: FormData): Promise<void> {
  const id = text(form, "id");
  const token = await tokenOrLogin(OWNER_ROUTES.listings);
  let outcome = "deleted";
  try {
    await apiRequest(`owner/listings/${encodeURIComponent(id)}`, { method: "DELETE", accessToken: token, quietClientErrors: true });
  } catch {
    outcome = "delete-failed";
  }
  revalidatePath("/owner", "layout");
  redirect(`${OWNER_ROUTES.listings}?saved=${outcome}`);
}
