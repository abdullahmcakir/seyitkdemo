"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine } from "@/lib/types";

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (line: Omit<CartLine, "quantity">, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  /** Saleor'daki güncel birim fiyatları sepete yazar (kampanya başladı/bitti, fiyat değişti). */
  syncPrices: (prices: Record<string, number>) => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "sk-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, ready]);

  const add = useCallback((line: Omit<CartLine, "quantity">, qty = 1) => {
    setLines((prev) => {
      const ex = prev.find((l) => l.variantId === line.variantId);
      if (ex) return prev.map((l) => (l.variantId === line.variantId ? { ...l, quantity: l.quantity + qty } : l));
      return [...prev, { ...line, quantity: qty }];
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((variantId: string, qty: number) => {
    setLines((prev) =>
      qty <= 0 ? prev.filter((l) => l.variantId !== variantId) : prev.map((l) => (l.variantId === variantId ? { ...l, quantity: qty } : l))
    );
  }, []);

  const remove = useCallback((variantId: string) => setLines((p) => p.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setLines([]), []);
  const syncPrices = useCallback((prices: Record<string, number>) => {
    setLines((prev) => {
      const changed = prev.some((l) => prices[l.variantId] !== undefined && Math.abs(prices[l.variantId] - l.price) > 0.001);
      return changed ? prev.map((l) => (prices[l.variantId] !== undefined ? { ...l, price: prices[l.variantId] } : l)) : prev;
    });
  }, []);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.quantity * l.price, 0),
      open,
      setOpen,
      add,
      setQty,
      remove,
      clear,
      syncPrices,
    }),
    [lines, open, add, setQty, remove, clear, syncPrices]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart CartProvider içinde kullanılmalı");
  return c;
}
