import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "tg_cart_v1";

const readCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const keyOf = (item) => `${item.productId}:${item.variantId}`;

// Pang-display lang ang presyo rito. Ang BACKEND ang kukuha ng tunay na presyo sa pag-order.
export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Puno o naka-block ang storage: gagana pa rin ang cart habang bukas ang page
    }
  }, [items]);

  const value = useMemo(() => {
    const add = (item, quantity = 1) =>
      setItems((current) => {
        const existing = current.find((i) => keyOf(i) === keyOf(item));
        const max = item.stock ?? 99;
        if (existing) {
          return current.map((i) =>
            keyOf(i) === keyOf(item)
              ? { ...i, ...item, quantity: Math.min(i.quantity + quantity, max) }
              : i,
          );
        }
        return [...current, { ...item, quantity: Math.min(quantity, max) }];
      });

    const setQuantity = (key, quantity) =>
      setItems((current) =>
        current.map((i) =>
          keyOf(i) === key ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock ?? 99)) } : i,
        ),
      );

    const remove = (key) => setItems((current) => current.filter((i) => keyOf(i) !== key));
    const clear = () => setItems([]);

    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    return { items, add, setQuantity, remove, clear, count, subtotal, keyOf };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
};
