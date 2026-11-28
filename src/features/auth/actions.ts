"use server";

import { redirect } from "next/navigation";
import { apiRequest } from "@/lib/api/client";
import { isApiError, type ApiError } from "@/lib/api/errors";
import type { AuthSession, PromotionalChannel, RegisterRequest } from "@/lib/api/types";
import { ACCESS_COOKIE } from "@/lib/auth/cookies";
import { endSession, storeSession } from "@/lib/auth/session";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { PROMOTIONAL_CHANNELS, parseRole, safeNextPath, type AccountRole } from "./roles";

export interface AuthFormState {
  /** Message for the whole form (shown in an alert). */
  error?: string;
  /** Messages per form field name. */
  fieldErrors?: Record<string, string>;
  /** Submitted values to put back in the form (never the password). */
  values?: Record<string, string | string[]>;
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
};

const FIELD_MESSAGES: Record<string, Record<string, string>> = {
  email: { default: "Enter a valid email address." },
  password: { default: "Use at least 8 characters with a letter and a number." },
  fullName: { default: "Enter your full name (2 to 100 characters)." },
  channels: { default: "Choose at least one place where you'll promote Rentivo." },
  websiteUrl: { default: "Enter a full link starting with https://" },
  roles: { default: "Choose how you'll use Rentivo." },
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

/** Why `session.user` can't sign in with the chosen role, or null when it can. */
function roleProblem(role: AccountRole, session: AuthSession): string | null {
  if (role === "owner" && !session.user.roles.includes("PROVIDER")) {
    return "This account isn't registered as an owner. Log in as a renter, or create an owner account.";
  }
  return null;
}

/** Log in, checking that the account holds the role chosen on the form. */
export async function loginAction(_previous: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  const role = parseRole(text(form, "role")) ?? "renter";
  const email = text(form, "email");
  const values = { role, email };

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

  const problem = roleProblem(role, session);
  if (problem) {
    // Not signed in with this role: end the session the API just opened.
    await apiRequest("auth/logout", {
      method: "POST",
      body: { refreshToken: session.refreshToken },
      quietClientErrors: true,
    }).catch(() => undefined);
    return { error: problem, values };
  }

  await storeSession(session);
  redirect(safeNextPath(text(form, "next")) ?? "/");
}

/** Create an account with the chosen roles (and an affiliate application), then sign in. */
export async function signupAction(_previous: AuthFormState | undefined, form: FormData): Promise<AuthFormState> {
  const chosen = form.getAll("roles").map(parseRole).filter((role): role is AccountRole => role !== null);
  const values = {
    fullName: text(form, "fullName"),
    email: text(form, "email"),
    roles: chosen,
  };

  const fieldErrors: Record<string, string> = {};
  if (chosen.length === 0) fieldErrors.roles = FIELD_MESSAGES.roles.default;
  if (Object.keys(fieldErrors).length > 0) return { error: "Please check the highlighted fields.", fieldErrors, values };

  const body: RegisterRequest = {
    fullName: values.fullName,
    email: values.email,
    password: String(form.get("password") ?? ""),
    roles: chosen.includes("owner") ? ["CUSTOMER", "PROVIDER"] : ["CUSTOMER"],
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
      };
    }
    return {
      error: messageFor(error),
      fieldErrors: isApiError(error) ? fieldErrorsFrom(error) : undefined,
      values,
    };
  }

  await storeSession(session);
  redirect(safeNextPath(text(form, "next")) ?? "/");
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
