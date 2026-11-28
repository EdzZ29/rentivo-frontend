"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide";
import { MorphIcon, type MorphHandle } from "morphicons/react";
import { Logo } from "@/components/brand/logo";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { NavLink } from "@/config/site";
import { logoutAction } from "@/features/auth/actions";

interface MobileMenuProps {
  links: NavLink[];
  login: NavLink;
  signup: NavLink;
  /** Signed-in user's name; replaces Log in / Sign up with a Log out button. */
  userName?: string;
}

const iconButton =
  "inline-flex size-10 items-center justify-center rounded-lg text-[color:var(--hdr-fg,var(--color-navy))] hover:bg-[color:var(--hdr-hover,var(--color-subtle))]";

/** Close button inside the open menu: morphs menu → x in the spot of the menu button (Morph Icons). */
function MorphingClose() {
  const ref = useRef<MorphHandle>(null);
  useEffect(() => {
    ref.current?.morphTo(X);
  }, []);
  return (
    <SheetClose className={iconButton}>
      <MorphIcon ref={ref} icon={Menu} size={22} reducedMotion="user" aria-hidden="true" />
      <span className="sr-only">Close menu</span>
    </SheetClose>
  );
}

/**
 * Header navigation below laptop width (FR-007): a modal sheet — focus moves in and is trapped,
 * Escape or the close button closes it and focus returns to the menu button; choosing any link
 * closes it.
 */
export function MobileMenu({ links, login, signup, userName }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className={iconButton}>
        <MorphIcon icon={Menu} size={22} reducedMotion="user" aria-hidden="true" />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        className="h-dvh gap-0 border-0 bg-surface p-0"
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Site navigation</SheetDescription>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4 sm:px-6">
          <Logo size={30} />
          <MorphingClose />
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-6">
          <ul className="flex flex-col">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex min-h-12 items-center rounded-lg px-3 text-base font-medium text-ink hover:bg-subtle"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          {userName ? (
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-6">
              <p className="min-w-0 truncate text-sm text-muted">
                Signed in as <span className="font-semibold text-ink">{userName}</span>
              </p>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-line px-4 text-sm font-medium text-ink hover:bg-subtle"
                >
                  Log out
                </button>
              </form>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-6">
              <Link
                href={login.href}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-line text-sm font-medium text-ink hover:bg-subtle"
              >
                {login.label}
              </Link>
              <Link
                href={signup.href}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-medium text-white hover:bg-primary-hover"
              >
                {signup.label}
              </Link>
            </div>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
