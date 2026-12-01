import Link from "next/link";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { authLinks, mainNav } from "@/config/site";
import { logoutAction } from "@/features/auth/actions";
import { AUTH_ROUTES } from "@/features/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";

const GHOST =
  "hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-[color:var(--hdr-fg)] transition-[background-color] hover:bg-[color:var(--hdr-hover)] sm:inline-flex";
const CTA =
  "hidden h-10 items-center rounded-full bg-[color:var(--hdr-cta-bg)] px-5 text-sm font-semibold text-[color:var(--hdr-cta-fg)] transition-[background-color] hover:bg-primary hover:text-white sm:inline-flex";

/** Log in / Sign up for guests. Also the fallback while the session is read. */
export function GuestActions() {
  return (
    <>
      <Link href={authLinks.login.href} className={GHOST}>
        {authLinks.login.label}
      </Link>
      <Link href={authLinks.signup.href} className={CTA}>
        {authLinks.signup.label}
      </Link>
      <div className="lg:hidden">
        <MobileMenu links={mainNav} login={authLinks.login} signup={authLinks.signup} />
      </div>
    </>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

/** Header actions for the current visitor: their name and Log out when signed in. */
export async function HeaderAccount() {
  const user = await getCurrentUser();
  if (!user) return <GuestActions />;

  const firstName = user.fullName.split(/\s+/)[0] ?? user.fullName;
  return (
    <>
      <span className="hidden items-center gap-2 pr-1 text-sm font-semibold text-[color:var(--hdr-fg)] sm:inline-flex">
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-full bg-[color:var(--hdr-cta-bg)] text-xs font-bold text-[color:var(--hdr-cta-fg)]"
        >
          {initials(user.fullName)}
        </span>
        <span className="max-w-32 truncate">Hi, {firstName}</span>
      </span>
      {user.roles.includes("PROVIDER") && (
        <Link href={AUTH_ROUTES.owner.home} className={GHOST}>
          Dashboard
        </Link>
      )}
      <form action={logoutAction}>
        <button type="submit" className={GHOST}>
          Log out
        </button>
      </form>
      <div className="lg:hidden">
        <MobileMenu links={mainNav} login={authLinks.login} signup={authLinks.signup} userName={user.fullName} />
      </div>
    </>
  );
}
