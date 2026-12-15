import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="admin-root min-h-dvh bg-neutral-50 font-sans text-neutral-900 [color-scheme:light]">{children}</div>;
}
