import type { BookingField } from "@/lib/api/types";

/**
 * The checkout form's rules, shared by the client form and unit tests. They mirror the API's
 * checks (the API decides), so renters see problems before sending.
 */

/** Rentivo's times are Philippine time. `2026-12-03T10:00` → `2026-12-03T10:00:00+08:00`. */
export function manilaIso(local: string): string | null {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ? `${local}:00+08:00` : null;
}

/** `2026-12-03` + `10:00` → `2026-12-03T10:00`, or "" when the date is missing. */
export const joinLocal = (date: string, time: string) => (date ? `${date}T${time || "00:00"}` : "");

/** Raw form values: text inputs and selects as strings, checkboxes as booleans. */
export type RawAnswers = Record<string, string | boolean>;
export type Answer = string | number | boolean;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Fields grouped by their section, in form order. */
export function sectionsOf<T extends { section: string }>(fields: readonly T[]): { title: string; fields: T[] }[] {
  const sections: { title: string; fields: T[] }[] = [];
  for (const field of fields) {
    const section = sections.find((item) => item.title === field.section);
    if (section) section.fields.push(field);
    else sections.push({ title: field.section, fields: [field] });
  }
  return sections;
}

/** Whether the field must be answered, given the other answers (e.g. address when delivery). */
export function isRequired(field: BookingField, raw: RawAnswers): boolean {
  if (field.required) return true;
  const condition = field.requiredWhen;
  return condition ? raw[condition.key] === condition.value : false;
}

/** Typed answers for the API, and messages keyed `details.<key>` like the API's errors. */
export function checkAnswers(fields: readonly BookingField[], raw: RawAnswers): { details: Record<string, Answer>; errors: Record<string, string> } {
  const details: Record<string, Answer> = {};
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const value = raw[field.key];
    const key = `details.${field.key}`;
    if (field.type === "BOOLEAN") {
      if (value === true) details[field.key] = true;
      continue;
    }
    const text = typeof value === "string" ? value.trim() : "";
    if (text === "") {
      if (isRequired(field, raw)) errors[key] = `Enter ${field.label.toLowerCase()}.`;
      continue;
    }
    switch (field.type) {
      case "NUMBER": {
        const number = Number(text);
        if (!Number.isInteger(number)) errors[key] = "Enter a whole number.";
        else if ((field.min !== null && number < field.min) || (field.max !== null && number > field.max)) {
          errors[key] = field.max !== null ? `Enter ${field.min ?? 0} to ${field.max}.` : `Enter at least ${field.min}.`;
        } else details[field.key] = number;
        break;
      }
      case "TIME":
        if (!TIME.test(text)) errors[key] = "Enter a time such as 14:30.";
        else details[field.key] = text;
        break;
      case "SELECT":
        if (!field.options.some((option) => option.value === text)) errors[key] = "Choose one of the options.";
        else details[field.key] = text;
        break;
      default: {
        const max = field.max ?? 200;
        if (text.length > max) errors[key] = `Keep it to ${max} characters.`;
        else details[field.key] = text;
      }
    }
  }
  return { details, errors };
}

export const DIAL_CODES = [
  { code: "+63", label: "Philippines (+63)" },
  { code: "+1", label: "United States / Canada (+1)" },
  { code: "+61", label: "Australia (+61)" },
  { code: "+44", label: "United Kingdom (+44)" },
  { code: "+81", label: "Japan (+81)" },
  { code: "+82", label: "South Korea (+82)" },
  { code: "+86", label: "China (+86)" },
  { code: "+65", label: "Singapore (+65)" },
  { code: "+60", label: "Malaysia (+60)" },
  { code: "+971", label: "United Arab Emirates (+971)" },
];

export interface ContactDraft {
  fullName: string;
  dialCode: string;
  mobile: string;
  email: string;
}

/** The API's contact object, or messages keyed `contact.<field>`. */
export function checkContact(contact: ContactDraft): { contact: { fullName: string; phone: string; email: string } | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const fullName = contact.fullName.trim();
  // "0917 123 4567" with +63 → "+63 917 123 4567".
  const mobile = contact.mobile.trim().replace(/^0+/, "");
  const email = contact.email.trim().toLowerCase();
  if (fullName.length < 2 || fullName.length > 100) errors["contact.fullName"] = "Enter your full name.";
  if (!/^[0-9][0-9 ()-]{5,20}$/.test(mobile)) errors["contact.phone"] = "Enter your mobile number, e.g. 917 123 4567.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) errors["contact.email"] = "Enter a valid email address.";
  return Object.keys(errors).length > 0 ? { contact: null, errors } : { contact: { fullName, phone: `${contact.dialCode} ${mobile}`, email }, errors };
}
