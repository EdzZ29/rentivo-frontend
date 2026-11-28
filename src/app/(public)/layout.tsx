import { PublicShell } from "@/components/layout/public-shell";

/** Every public page: header, content, footer. */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return <PublicShell>{children}</PublicShell>;
}
