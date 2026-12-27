"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { cart, cartCount, useStore } from "@/lib/store";
import { useOverlay } from "@/lib/use-overlay";
import { BagIcon, ChevronIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "./icons";
import { SearchOverlay } from "./search-overlay";
import { ProductMedia } from "./product-media";
import { useShop } from "./store-provider";

function blurActive() {
  // closes the CSS (:focus-within) mega menu after a link is clicked
  (document.activeElement as HTMLElement | null)?.blur();
}

export function Header() {
  const { products, categories, drops, settings } = useShop();
  const brand = settings.store.name;
  const featured = products.find((p) => p.tags.includes("new")) ?? products[0];
  const count = useStore(cartCount);
  const wishCount = useStore((s) => s.wishlist.length);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  useOverlay(menuOpen, closeMenu);
  useOverlay(searchOpen, closeSearch);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 md:px-6">
          {/* Left: nav */}
          <div className="flex items-center gap-1">
            <button onClick={() => setMenuOpen(true)} className="grid size-10 place-items-center rounded-full hover:bg-panel lg:hidden" aria-label="Open menu">
              <MenuIcon />
            </button>
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
              <div className="group relative">
                <Link href="/collections/all" onClick={blurActive} className="flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium uppercase tracking-wider text-bone hover:bg-panel">
                  Shop <ChevronIcon className="size-3.5 transition group-hover:rotate-180 group-focus-within:rotate-180" />
                </Link>
                {/* Mega menu */}
                <div className="invisible absolute left-0 top-full w-[720px] translate-y-2 pt-3 opacity-0 transition duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  <div className="grid grid-cols-[1fr_1fr_220px] gap-8 rounded-lg border border-line bg-ink p-6 shadow-2xl shadow-black/50">
                    <div>
                      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Apparel</p>
                      <ul className="space-y-2.5">
                        <li><Link href="/collections/all" onClick={blurActive} className="text-sm text-bone hover:text-acid">Shop all</Link></li>
                        {categories.map((c) => (
                          <li key={c.slug}><Link href={`/collections/${c.slug}`} onClick={blurActive} className="text-sm text-bone hover:text-acid">{c.name}</Link></li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Drops</p>
                      <ul className="space-y-2.5">
                        {drops.map((d) => (
                          <li key={d.slug}>
                            <Link href={`/collections/${d.slug}`} onClick={blurActive} className="flex items-center gap-2 text-sm text-bone hover:text-acid">
                              <span className="size-2 rounded-full" style={{ background: d.accent }} />
                              {d.name} {d.number && <span className="text-xs text-muted">#{d.number}</span>}
                            </Link>
                          </li>
                        ))}
                        <li className="pt-2"><Link href="/collections/new-arrivals" onClick={blurActive} className="text-sm text-bone hover:text-acid">New arrivals</Link></li>
                        <li><Link href="/collections/bestsellers" onClick={blurActive} className="text-sm text-bone hover:text-acid">Bestsellers</Link></li>
                      </ul>
                    </div>
                    {featured && <Link href={`/products/${featured.slug}`} onClick={blurActive} className="group/f block">
                      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-tile">
                        <ProductMedia product={featured} brand={brand} view="back" sizes="220px" className="transition group-hover/f:scale-105" />
                      </div>
                      <p className="mt-2 text-xs uppercase tracking-widest text-acid">Featured</p>
                      <p className="text-sm text-bone">{featured.name}</p>
                    </Link>}
                  </div>
                </div>
              </div>
              {settings.navigation.map((l) => (
                <Link key={l.href + l.label} href={l.href} className={`rounded-full px-3 py-2 text-sm font-medium uppercase tracking-wider hover:bg-panel ${l.highlight ? "text-acid" : "text-bone"}`}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center: logo */}
          <Link href="/" className="font-display text-3xl uppercase tracking-wider text-bone" aria-label={`${brand} home`}>
            {settings.store.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.store.logo} alt={brand} className="h-[3.75rem] w-auto max-w-40 object-contain" />
            ) : (
              brand
            )}
          </Link>

          {/* Right: actions */}
          <div className="flex items-center justify-end gap-0.5">
            <button onClick={() => setSearchOpen(true)} className="grid size-10 place-items-center rounded-full text-bone hover:bg-panel" aria-label="Search">
              <SearchIcon />
            </button>
            <Link href="/wishlist" className="relative hidden size-10 place-items-center rounded-full text-bone hover:bg-panel sm:grid" aria-label={`Wishlist, ${wishCount} items`}>
              <HeartIcon />
              {wishCount > 0 && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-bone px-1 text-[10px] font-bold text-ink">{wishCount}</span>}
            </Link>
            <button onClick={cart.open} className="relative grid size-10 place-items-center rounded-full text-bone hover:bg-panel" aria-label={`Cart, ${count} items`}>
              <BagIcon />
              {count > 0 && <span key={count} className="absolute right-0.5 top-0.5 grid min-w-[18px] animate-pop place-items-center rounded-full bg-acid px-1 text-[10px] font-bold text-ink">{count}</span>}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div className={`fixed inset-0 z-50 lg:hidden ${menuOpen ? "" : "pointer-events-none"}`} aria-hidden={!menuOpen}>
        <div className={`absolute inset-0 bg-black/60 transition-opacity ${menuOpen ? "opacity-100" : "opacity-0"}`} onClick={closeMenu} />
        <nav
          className={`absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-ink transition-transform duration-300 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
          aria-label="Mobile"
          inert={!menuOpen}
        >
          <div className="flex h-16 items-center justify-between border-b border-line px-4">
            {settings.store.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.store.logo} alt={brand} className="h-[3.75rem] w-auto max-w-40 object-contain" />
            ) : (
              <span className="font-display text-2xl uppercase tracking-wider">{brand}</span>
            )}
            <button onClick={closeMenu} className="grid size-10 place-items-center rounded-full hover:bg-panel" aria-label="Close menu"><CloseIcon /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Drops</p>
            <div className="mb-8 grid grid-cols-3 gap-2">
              {drops.map((d) => (
                <Link key={d.slug} href={`/collections/${d.slug}`} onClick={closeMenu} className="rounded-md border border-line p-3 text-center">
                  <span className="block font-display text-2xl" style={{ color: d.accent }}>{d.number || "•"}</span>
                  <span className="text-xs">{d.name}</span>
                </Link>
              ))}
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">Shop</p>
            <ul className="divide-y divide-line border-y border-line">
              {[{ slug: "all", name: "Shop all" }, { slug: "new-arrivals", name: "New arrivals" }, ...categories, { slug: "bestsellers", name: "Bestsellers" }].map((c) => (
                <li key={c.slug}>
                  <Link href={`/collections/${c.slug}`} onClick={closeMenu} className="flex items-center justify-between py-3.5 font-display text-xl uppercase tracking-wide">
                    {c.name} <ChevronIcon className="size-4 -rotate-90 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-6 space-y-3 text-sm text-muted">
              {settings.navigation.filter((l) => !l.href.startsWith("/collections")).map((l) => (
                <li key={l.href + l.label}><Link href={l.href} onClick={closeMenu}>{l.label}</Link></li>
              ))}
              <li><Link href="/wishlist" onClick={closeMenu}>Wishlist {wishCount > 0 && `(${wishCount})`}</Link></li>
              <li><Link href="/contact" onClick={closeMenu}>Contact us</Link></li>
            </ul>
          </div>
        </nav>
      </div>

      <SearchOverlay open={searchOpen} onClose={closeSearch} />
    </>
  );
}
