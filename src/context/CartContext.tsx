import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  hasFixedPrice,
  STORE_SETTINGS,
  type GameItem,
  type GamePackage,
} from '../data/catalog';
import { useStore } from './StoreContext';

const CART_KEY = 'celestia-cart-v1';

interface StoredCartRow {
  game: string;
  pkg: string;
  qty: number;
}

export interface CartLine {
  key: string;
  game: GameItem;
  pkg: GamePackage;
  qty: number;
  unit: number | null;
  lineTotal: number | null;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  knownSubtotal: number;
  unpricedCount: number;
  total: number | null;
  add: (gameSlug: string, pkgId: string, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  removeMany: (keys: string[]) => void;
  clear: () => void;
}

const makeKey = (game: string, pkg: string) => `${game}::${pkg}`;

const clampQty = (qty: number, maxQty: number = STORE_SETTINGS.maxQty): number => {
  const n = Math.floor(qty);
  return Number.isFinite(n) ? Math.min(maxQty, Math.max(1, n)) : 1;
};

function readCartFromStorage(): StoredCartRow[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const map = new Map<string, StoredCartRow>();
    for (const row of parsed) {
      if (!row || typeof row.game !== 'string' || typeof row.pkg !== 'string') continue;
      const k = makeKey(row.game, row.pkg);
      const prev = map.get(k);
      map.set(k, {
        game: row.game,
        pkg: row.pkg,
        qty: clampQty((prev?.qty ?? 0) + clampQty(Number(row.qty) || 1)),
      });
    }
    return [...map.values()];
  } catch {
    return [];
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { settings, getGameBySlug, getPackageById } = useStore();
  const [rows, setRows] = useState<StoredCartRow[]>(() => readCartFromStorage());
  const rowsRef = useRef(rows);

  const persist = useCallback((next: StoredCartRow[]) => {
    rowsRef.current = next;
    setRows(next);
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_KEY) return;
      const next = readCartFromStorage();
      rowsRef.current = next;
      setRows(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const add = useCallback(
    (gameSlug: string, pkgId: string, qty = 1) => {
      const game = getGameBySlug(gameSlug);
      if (!game || !getPackageById(game, pkgId)) return;
      const curr = rowsRef.current;
      const existing = curr.find((r) => r.game === gameSlug && r.pkg === pkgId);
      const next = existing
        ? curr.map((r) =>
            r === existing ? { ...r, qty: clampQty(r.qty + clampQty(qty, settings.maxQty), settings.maxQty) } : r
          )
        : [...curr, { game: gameSlug, pkg: pkgId, qty: clampQty(qty, settings.maxQty) }];
      persist(next);
    },
    [persist, getGameBySlug, getPackageById, settings.maxQty]
  );

  const setQty = useCallback(
    (key: string, qty: number) => {
      persist(
        rowsRef.current.map((r) =>
          makeKey(r.game, r.pkg) === key ? { ...r, qty: clampQty(qty, settings.maxQty) } : r
        )
      );
    },
    [persist, settings.maxQty]
  );

  const remove = useCallback(
    (key: string) => {
      persist(rowsRef.current.filter((r) => makeKey(r.game, r.pkg) !== key));
    },
    [persist]
  );

  const removeMany = useCallback(
    (keys: string[]) => {
      const set = new Set(keys);
      if (set.size === 0) return;
      persist(rowsRef.current.filter((r) => !set.has(makeKey(r.game, r.pkg))));
    },
    [persist]
  );

  const clear = useCallback(() => {
    persist([]);
  }, [persist]);

  const value = useMemo<CartContextValue>(() => {
    const lines: CartLine[] = [];
    for (const row of rows) {
      const game = getGameBySlug(row.game);
      const pkg = game ? getPackageById(game, row.pkg) : undefined;
      if (!game || !pkg) continue;
      const unit = hasFixedPrice(pkg) ? pkg.priceDzd : null;
      const qty = clampQty(row.qty, settings.maxQty);
      lines.push({
        key: makeKey(row.game, row.pkg),
        game,
        pkg,
        qty,
        unit,
        lineTotal: unit === null ? null : unit * qty,
      });
    }
    const knownSubtotal = lines.reduce((sum, l) => sum + (l.lineTotal ?? 0), 0);
    const unpricedCount = lines.filter((l) => l.lineTotal === null).length;
    const total = unpricedCount === 0 && lines.length > 0 ? knownSubtotal : null;
    const count = lines.reduce((sum, l) => sum + l.qty, 0);

    return {
      lines,
      count,
      knownSubtotal,
      unpricedCount,
      total,
      add,
      setQty,
      remove,
      removeMany,
      clear,
    };
  }, [rows, getGameBySlug, getPackageById, settings.maxQty, add, setQty, remove, removeMany, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
