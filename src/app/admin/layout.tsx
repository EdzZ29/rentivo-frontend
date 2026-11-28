import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Rentivo Admin" },
  robots: { index: false, follow: false },
};

/** Administration area: its own shell, separate from the public site header and footer. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="border-b border-white/10 bg-navy text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <span className="[--hdr-fg:#ffffff]">
            <Logo size={28} />
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold tracking-wide uppercase">
            Admin
          </span>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
