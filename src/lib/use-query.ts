"use client";

import { useMemo, useSyncExternalStore } from "react";

const CHANGED = "store:query";

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  window.addEventListener(CHANGED, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(CHANGED, cb);
  };
};

/**
 * The URL's query string as state, so filtered views can be shared and survive a
 * refresh. Server HTML renders with no query, which keeps these pages static
 * (useSearchParams would push the whole product grid out of the static HTML).
 */
export function useQuery() {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const params = useMemo(() => new URLSearchParams(search), [search]);
  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const q = next.toString();
    window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
    window.dispatchEvent(new Event(CHANGED));
  }
  return { params, update };
}
