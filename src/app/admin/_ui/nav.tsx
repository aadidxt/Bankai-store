"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const I = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[18px] shrink-0" aria-hidden>
    <path d={d} />
  </svg>
);

export const NAV = [
  { href: "/admin", label: "Dashboard", icon: I("M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10") },
  { href: "/admin/orders", label: "Orders", icon: I("M6 2h12l2 5H4l2-5zM4 7h16v13a2 2 0 01-2 2H6a2 2 0 01-2-2V7zM9 11a3 3 0 006 0") },
  { href: "/admin/products", label: "Products", icon: I("M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 01-8 0z") },
  { href: "/admin/inventory", label: "Inventory", icon: I("M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8") },
  { href: "/admin/collections", label: "Collections", icon: I("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z") },
  { href: "/admin/coupons", label: "Coupons", icon: I("M3 9V6a1 1 0 011-1h16a1 1 0 011 1v3a3 3 0 000 6v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3a3 3 0 000-6zM10 5v14") },
  { href: "/admin/customers", label: "Customers", icon: I("M16 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 10a3 3 0 100-6 3 3 0 000 6zM22 19v-1a4 4 0 00-3-3.9M16 4.1a3 3 0 010 5.8") },
  { href: "/admin/reviews", label: "Reviews", icon: I("M12 3l2.7 5.6 6.1.8-4.500 4.200 1.100 6.100L12 16.800 6.600 19.700l1.100-6.100L3.200 9.400l6.100-.8z") },
  { href: "/admin/restock", label: "Restock requests", icon: I("M6 9a6 6 0 0112 0c0 6 2.500 7 2.500 7h-17S6 15 6 9zM10 20a2.200 2.200 0 004 0") },
  { divider: "Website" },
  { href: "/admin/content", label: "Site content", icon: I("M4 5h16M4 5v14h16V5M4 10h16M9 10v9") },
  { href: "/admin/pages", label: "Pages", icon: I("M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5zM14 3v5h5M9 13h6M9 17h6") },
  { href: "/admin/media", label: "Media", icon: I("M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9.5a1 1 0 100-.01") },
  { href: "/admin/subscribers", label: "Subscribers", icon: I("M4 6h16v12H4zM4 7l8 6 8-6") },
  { href: "/admin/settings", label: "Settings", icon: I("M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z") },
] as const;

const isActive = (path: string | null, href: string) => (href === "/admin" ? path === "/admin" : !!path && (path === href || path.startsWith(`${href}/`)));

/** Sidebar links. Rendered once without the current path as a Suspense fallback. */
export function SideNav({ highlight = true }: { highlight?: boolean }) {
  return highlight ? <ActiveNav /> : <NavList path={null} />;
}

function ActiveNav() {
  return <NavList path={usePathname()} />;
}

function NavList({ path }: { path: string | null }) {
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:pb-0">
      {NAV.map((item) =>
        "divider" in item ? (
          <p key={item.divider} className="mt-5 hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 lg:block">{item.divider}</p>
        ) : (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(path, item.href) ? "page" : undefined}
            className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 aria-[current=page]:bg-neutral-900 aria-[current=page]:text-white"
          >
            {item.icon}
            {item.label}
          </Link>
        ),
      )}
    </nav>
  );
}
