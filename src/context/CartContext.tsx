'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { MAX_QTY_PER_ITEM } from '@/lib/constants';
import type { CatalogProduct } from '@/lib/types';

const STORAGE_KEY = 'siena-cart-v2';

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  imageUrl: string;
  stock: number;
  quantity: number;
}

export type AddResult = 'added' | 'max' | 'soldout';

interface CartContextValue {
  items: CartItem[];
  /** false sampai keranjang selesai dibaca dari localStorage (hindari flash "keranjang kosong"). */
  ready: boolean;
  addToCart: (product: CatalogProduct, qty?: number) => AddResult;
  updateQuantity: (productId: number, qty: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart harus dipakai di dalam <CartProvider>');
  return ctx;
}

/** Batas jumlah per produk: sisa stok, maksimal MAX_QTY_PER_ITEM (sama dengan validasi server). */
export const maxQty = (stock: number) => Math.max(0, Math.min(stock, MAX_QTY_PER_ITEM));

function parseStored(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: CartItem[] = [];
    for (const x of data) {
      if (
        x && Number.isInteger(x.productId) && Number.isInteger(x.quantity) && x.quantity > 0 &&
        typeof x.name === 'string' && typeof x.imageUrl === 'string' &&
        Number.isFinite(x.price) && Number.isFinite(x.stock)
      ) {
        out.push({ productId: x.productId, name: x.name, price: x.price, imageUrl: x.imageUrl, stock: x.stock, quantity: x.quantity });
      }
    }
    return out;
  } catch {
    return [];
  }
}

/** Samakan snapshot keranjang dengan katalog terbaru dari server (harga, stok, produk yang sudah dihapus). */
function reconcile(items: CartItem[], catalog: CatalogProduct[]): CartItem[] {
  const byId = new Map<number, CatalogProduct>(catalog.map((p) => [p.id, p] as const));
  const out: CartItem[] = [];
  for (const it of items) {
    const p = byId.get(it.productId);
    if (!p || maxQty(p.stock) === 0) continue;
    out.push({
      productId: p.id, name: p.name, price: p.price, imageUrl: p.imageUrl, stock: p.stock,
      quantity: Math.min(it.quantity, maxQty(p.stock)),
    });
  }
  return JSON.stringify(out) === JSON.stringify(items) ? items : out;
}

export function CartProvider({ catalog, children }: { catalog: CatalogProduct[]; children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const itemsRef = useRef<CartItem[]>([]); // sumber kebenaran sinkron → aman untuk klik beruntun

  const commit = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  // Muat dari localStorage lalu sinkronkan dengan katalog
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      /* storage diblokir */
    }
    commit(reconcile(parseStored(raw), catalog));
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Katalog berubah (stok/harga diperbarui server) → sinkronkan lagi
  useEffect(() => {
    if (!ready) return;
    const next = reconcile(itemsRef.current, catalog);
    if (next !== itemsRef.current) commit(next);
  }, [catalog, ready, commit]);

  // Simpan ke localStorage
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* penyimpanan penuh */
    }
  }, [items, ready]);

  const addToCart = useCallback(
    (product: CatalogProduct, qty = 1): AddResult => {
      const limit = maxQty(product.stock);
      if (limit === 0) return 'soldout';
      const current = itemsRef.current;
      const existing = current.find((i) => i.productId === product.id);
      const want = (existing?.quantity ?? 0) + Math.max(1, Math.floor(qty));
      const next = Math.min(want, limit);
      if (existing && next === existing.quantity) return 'max';

      const item: CartItem = {
        productId: product.id, name: product.name, price: product.price,
        imageUrl: product.imageUrl, stock: product.stock, quantity: next,
      };
      commit(existing ? current.map((i) => (i.productId === product.id ? item : i)) : [...current, item]);
      return next < want ? 'max' : 'added';
    },
    [commit]
  );

  const updateQuantity = useCallback(
    (productId: number, qty: number) => {
      const current = itemsRef.current;
      const it = current.find((i) => i.productId === productId);
      if (!it) return;
      const q = Math.floor(qty);
      if (!(q > 0)) return commit(current.filter((i) => i.productId !== productId)); // qty <= 0 → hapus
      const next = Math.min(q, maxQty(it.stock));
      commit(current.map((i) => (i.productId === productId ? { ...i, quantity: next } : i)));
    },
    [commit]
  );

  const removeFromCart = useCallback(
    (productId: number) => commit(itemsRef.current.filter((i) => i.productId !== productId)),
    [commit]
  );

  const clearCart = useCallback(() => commit([]), [commit]);

  const totalItems = useMemo(() => items.reduce((a, i) => a + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((a, i) => a + i.price * i.quantity, 0), [items]);

  const value = useMemo<CartContextValue>(
    () => ({ items, ready, addToCart, updateQuantity, removeFromCart, clearCart, totalItems, subtotal }),
    [items, ready, addToCart, updateQuantity, removeFromCart, clearCart, totalItems, subtotal]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
