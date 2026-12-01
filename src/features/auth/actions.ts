"use server";

import { redirect } from "next/navigation";
import { apiRequest } from "@/lib/api/client";
import { isApiError, type ApiError } from "@/lib/api/errors";
import type { AuthSession, PromotionalChannel, RegisterRequest } from "@/lib/api/types";
import { ACCESS_COOKIE } from "@/lib/auth/cookies";
import { endSession, storeSession } from "@/lib/auth/session";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { AUTH_ROUTES, PROMOTIONAL_CHANNELS, audienceOf, safeNextPath, type Audience } from "./roles";

export interface AuthFormState {
  /** Message for the whole form (shown in an alert). */
  error?: string;
  /** Messages per form field name. */
  fieldErrors?: Record<string, string>;
  /** Submitted values to put back in the form (never the password). */
  values?: Record<string, string | string[]>;
  /** The account belongs on another login page: say so and link to it. */
  wrongDoor?: { message: string; href: string; label: string };
}

const GENERIC_ERROR = "Something went wrong on our side. Please try again in a moment.";

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/** API field path → form field name. */
const FORM_FIELD: Record<string, string> = {
  email: "email",
  password: "password",
  fullName: "fullName",
  roles: "roles",
  promotionalChannels: "channels",
  websiteUrl: "websiteUrl",
  planCode: "planCode",
  acceptPartnerTerms: "acceptPartnerTerms",
};

const FIELD_MESSAGES: Record<string, Record<string, string>> = {
  email: { default: "Enter a valid email address." },
  password: { default: "Use at least 8 characters with a letter and a number." },
  fullName: { default: "Enter your full name (2 to 100 characters)." },
  channels: { default: "Choose at least one place where you'll promote Rentivo." },
  websiteUrl: { default: "Enter a full link starting with https://" },
  roles: { default: "Choose how you'll use Rentivo." },
  planCode: { default: "That plan isn't open right now. Choose another plan." },
  acceptPartnerTerms: { default: "Accept the commission and partner agreement terms to become an owner." },
};

function fieldErrorsFrom(error: ApiError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const item of error.fieldErrors) {
    const field = FORM_FIELD[item.field];
    if (field && !result[field]) result[field] = FIELD_MESSAGES[field]?.default ?? item.message;
  }
  return result;
}

function messageFor(error: unknown): string {
  if (!isApiError(error)) return GENERIC_ERROR;
  switch (error.code) {
    case "INVALID_CREDENTIALS":
      return "The email or password is incorrect.";
    case "ACCOUNT_SUSPENDED":
      return "This account is suspended. Please contact Rentivo support.";
    case "RATE_LIMITED":
      return "Too many attempts. Please wait a minute and try again.";
    case "VALIDATION_ERROR":
      return "Please check the highlighted fields.";
    default:
      return GENERIC_ERROR;
  }
}

/** Why this account can't sign in through `audience`'s page (with the right page), or null. */
function wrongDoor(audience: Audience, session: AuthSession): AuthFormState["wrongDoor"] | null {
  const owner = audienceOf(session.user.roles);
  if (owner === audience) return null;
  // Owners are renters too (every account holds CUSTOMER), so they may also use the renter login.
  if (audience === "renter" && owner === "owner") return null;
  if (owner === "admin") {
    return { message: "Administrator accounts sign in on the admin page.", href: AUTH_ROUTES.admin.login, label: "Go to admin sign in" };
  }
  if (owner === "owner") {
    return { message: "This is an owner account. Owners log in on the owner page.", href: AUTH_ROUTES.owner.login, label: "Go to owner login" };
  }
  return {
    message: "This is a renter account. Renters log in on the regular login page.",
    href: AUTH_ROUTES.renter.login,
    label: "Go to renter login",
  };
}

/** Renter login (/login). */
export async function loginAction(_previous: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  return signIn("renter", form);
}

/** Owner login (/owner/login). */
export async function ownerLoginAction(_previous: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  return signIn("owner", form);
}

/** Log in, refusing accounts that belong on another login page. */
async function signIn(audience: Audience, form: FormData): Promise<AuthFormState> {
  const email = text(form, "email");
  const values = { email };

  let session: AuthSession;
  try {
    session = await apiRequest<AuthSession>("auth/login", {
      method: "POST",
      body: { email, password: String(form.get("password") ?? "") },
      quietClientErrors: true,
    });
  } catch (error) {
    return { error: messageFor(error), values };
  }

  const problem = wrongDoor(audience, session);
  if (problem) {
    // Wrong login page: end the session the API just opened.
    await apiRequest("auth/logout", {
      method: "POST",
      body: { refreshToken: session.refreshToken },
      quietClientErrors: true,
    }).catch(() => undefined);
    return { wrongDoor: problem, values };
  }

  await storeSession(session);
  redirect(safeNextPath(text(form, "next")) ?? AUTH_ROUTES[audience].home);
}

/** Renter sign-up (/signup). */
export async function signupAction(_previous: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  return register("renter", form);
}

/** Owner sign-up (/owner/signup): an owner account can list rentals. */
export async function ownerSignupAction(_previous: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  return register("owner", form);
}

/** Create the account for `audience`, then sign in. */
async function register(audience: Audience, form: FormData): Promise<AuthFormState> {
  const planCode = text(form, "planCode");
  const acceptPartnerTerms = form.get("acceptPartnerTerms") === "true";
  const values = {
    fullName: text(form, "fullName"),
    email: text(form, "email"),
  };

  // Owners must accept the commission and partner agreement terms (the API checks this too).
  if (audience === "owner" && !acceptPartnerTerms) {
    return {
      error: "Please check the highlighted fields.",
      fieldErrors: { acceptPartnerTerms: FIELD_MESSAGES.acceptPartnerTerms.default },
      values,
    };
  }

  const body: RegisterRequest = {
    fullName: values.fullName,
    email: values.email,
    password: String(form.get("password") ?? ""),
    roles: audience === "owner" ? ["CUSTOMER", "PROVIDER"] : ["CUSTOMER"],
    ...(audience === "owner" ? { acceptPartnerTerms: true, ...(planCode ? { planCode } : {}) } : {}),
  };

  let session: AuthSession;
  try {
    session = await apiRequest<AuthSession>("auth/register", { method: "POST", body, quietClientErrors: true });
  } catch (error) {
    if (isApiError(error) && error.code === "EMAIL_ALREADY_REGISTERED") {
      return {
        error: "An account with this email already exists.",
        fieldErrors: { email: "This email is already registered. Log in instead." },
        values,
        wrongDoor: { message: "Already have an account?", href: AUTH_ROUTES[audience].login, label: "Log in" },
      };
    }
    return {
      error: messageFor(error),
      fieldErrors: isApiError(error) ? fieldErrorsFrom(error) : undefined,
      values,
    };
  }

  await storeSession(session);
  redirect(safeNextPath(text(form, "next")) ?? AUTH_ROUTES[audience].home);
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/");
}

/** Apply to the affiliate program as the signed-in user (Affiliate program page). */
export async function applyAffiliateAction(
  _previous: AuthFormState | undefined,
  form: FormData,
): Promise<AuthFormState> {
  const channels = form
    .getAll("channels")
    .filter((value): value is PromotionalChannel => PROMOTIONAL_CHANNELS.some((channel) => channel.value === value));
  const websiteUrl = text(form, "websiteUrl");
  const values = { channels, websiteUrl };
  if (channels.length === 0) {
    return { error: "Please check the highlighted fields.", fieldErrors: { channels: FIELD_MESSAGES.channels.default }, values };
  }

  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) redirect("/login?next=/affiliates");

  try {
    await apiRequest("affiliates/applications", {
      method: "POST",
      accessToken,
      body: { promotionalChannels: channels, ...(websiteUrl ? { websiteUrl } : {}) },
      quietClientErrors: true,
    });
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect("/login?next=/affiliates");
    if (isApiError(error) && error.code === "AFFILIATE_APPLICATION_EXISTS") {
      revalidatePath("/affiliates");
      return { error: "You've already applied to the affiliate program.", values };
    }
    return { error: messageFor(error), fieldErrors: isApiError(error) ? fieldErrorsFrom(error) : undefined, values };
  }

  revalidatePath("/affiliates");
  redirect("/affiliates?applied=1#apply");
}

/** Administrator sign-in (/admin). The API only accepts accounts with the ADMIN role. */
export async function adminLoginAction(
  _previous: AuthFormState | undefined,
  form: FormData,
): Promise<AuthFormState> {
  const email = text(form, "email");
  try {
    const session = await apiRequest<AuthSession>("auth/admin/login", {
      method: "POST",
      body: { email, password: String(form.get("password") ?? "") },
      quietClientErrors: true,
    });
    await storeSession(session);
  } catch (error) {
    return { error: messageFor(error), values: { email } };
  }
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await endSession();
  redirect("/admin");
}
