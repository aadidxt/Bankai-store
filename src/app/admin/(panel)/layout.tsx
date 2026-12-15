import Link from "next/link";
import { Suspense } from "react";
import { getAdmin } from "@/lib/server/auth";
import { SideNav } from "../_ui/nav";
import { PageSkeleton } from "../_ui/ui";
import { logoutAction } from "../login/actions";

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="lg:flex">
      <aside className="sticky top-0 z-30 border-b border-neutral-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-3 lg:py-5">
          <Link href="/admin" className="text-sm font-bold uppercase tracking-[0.2em]">Admin</Link>
          <Link href="/" target="_blank" className="text-xs font-medium text-neutral-500 hover:text-neutral-900">View store ↗</Link>
        </div>
        <Suspense fallback={<SideNav highlight={false} />}>
          <SideNav />
        </Suspense>
        <div className="mt-auto hidden border-t border-neutral-200 p-4 lg:block">
          <Suspense fallback={<div className="h-9" />}>
            <Account />
          </Suspense>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:ml-60 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}

async function Account() {
  const user = await getAdmin();
  if (!user) return null;
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-neutral-500">{user.email}</p>
      </div>
      <form action={logoutAction}>
        <button className="rounded-md px-2 py-1 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">Log out</button>
      </form>
    </div>
  );
}
