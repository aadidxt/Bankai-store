"use client";

import { useSyncExternalStore } from "react";
import type { CartLine } from "./types";

// A tiny dependency-free store (cart + wishlist + drawer state),
// persisted to localStorage and synced across browser tabs.

type State = { lines: CartLine[]; wishlist: string[]; cartOpen: boolean; ready: boolean };

const KEY = "store:v1";
const EMPTY: State = { lines: [], wishlist: [], cartOpen: false, ready: false };

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function set(next: Partial<State>, persist = true) {
  state = { ...state, ...next };
  if (persist) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ lines: state.lines, wishlist: state.wishlist }));
    } catch {}
  }
  emit();
}

function read(): Pick<State, "lines" | "wishlist"> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      lines: Array.isArray(raw.lines) ? raw.lines : [],
      wishlist: Array.isArray(raw.wishlist) ? raw.wishlist : [],
    };
  } catch {
    return { lines: [], wishlist: [] };
  }
}

function subscribe(listener: () => void) {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    state = { ...state, ...read(), ready: true };
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) set(read(), false);
    });
    queueMicrotask(emit);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(EMPTY),
  );
}

export const cart = {
  add(slug: string, size: string, qty = 1, open = true) {
    const id = `${slug}:${size}`;
    const existing = state.lines.find((l) => l.id === id);
    const lines = existing
      ? state.lines.map((l) => (l.id === id ? { ...l, qty: Math.min(10, l.qty + qty) } : l))
      : [...state.lines, { id, slug, size, qty }];
    set({ lines, cartOpen: open || state.cartOpen });
  },
  setQty(id: string, qty: number) {
    set({ lines: qty <= 0 ? state.lines.filter((l) => l.id !== id) : state.lines.map((l) => (l.id === id ? { ...l, qty: Math.min(10, qty) } : l)) });
  },
  remove(id: string) {
    set({ lines: state.lines.filter((l) => l.id !== id) });
  },
  clear() {
    set({ lines: [] });
  },
  open() {
    set({ cartOpen: true }, false);
  },
  close() {
    set({ cartOpen: false }, false);
  },
};

export const wishlist = {
  toggle(slug: string) {
    set({ wishlist: state.wishlist.includes(slug) ? state.wishlist.filter((s) => s !== slug) : [...state.wishlist, slug] });
  },
};

export const cartCount = (s: State) => s.lines.reduce((n, l) => n + l.qty, 0);
