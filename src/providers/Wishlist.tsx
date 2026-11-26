"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const KEY = "kbeauty-wishlist";

type Wishlist = {
  /** Product ids, most recently liked first. Empty until the browser's saved list is read. */
  ids: number[];
  has: (id: number) => boolean;
  /** Adds or removes the product; returns true when it is now liked. */
  toggle: (id: number) => boolean;
  /** False on the server and the first render, so pages can avoid flashing an empty list. */
  ready: boolean;
};

const Context = createContext<Wishlist | null>(null);

function read(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is number => Number.isInteger(v)) : [];
  } catch {
    return [];
  }
}

/**
 * Liked products, kept in this browser (no account needed). Other open tabs follow along through the
 * storage event.
 */
export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<number[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Reading localStorage has to wait until the page is in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIds(read());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setIds(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback((id: number) => {
    const current = read();
    const liked = !current.includes(id);
    const next = liked ? [id, ...current] : current.filter((v) => v !== id);
    try {
      localStorage.setItem(KEY, JSON.stringify(next.slice(0, 200)));
    } catch {
      // Private mode or full storage: the heart still works for this visit.
    }
    setIds(next);
    return liked;
  }, []);

  const value = useMemo<Wishlist>(() => ({ ids, has: (id) => ids.includes(id), toggle, ready }), [ids, toggle, ready]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useWishlist() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}
