import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';

const CartContext = createContext(null);
const KEY = 'marigold.cart.v1';
const FREE_FROM = 60;
const SHIPPING = 5;

export function cartReducer(state, a) {
  switch (a.type) {
    case 'add': {
      const found = state.find((l) => l._id === a.product._id);
      const max = a.product.stock;
      if (found) return state.map((l) => (l._id === found._id ? { ...l, qty: Math.min(max, l.qty + a.qty) } : l));
      const { _id, name, price, image, brand, stock, slug } = a.product;
      return [...state, { _id, name, price, image, brand, stock, slug, qty: Math.min(max, a.qty) }];
    }
    case 'qty':
      return state.map((l) => (l._id === a.id ? { ...l, qty: Math.max(1, Math.min(l.stock, a.qty)) } : l));
    case 'remove':
      return state.filter((l) => l._id !== a.id);
    case 'clear':
      return [];
    default:
      return state;
  }
}

const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};

export function CartProvider({ children }) {
  const [lines, dispatch] = useReducer(cartReducer, [], load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage unavailable */ }
  }, [lines]);

  const add = useCallback((product, qty = 1) => dispatch({ type: 'add', product, qty }), []);
  const value = useMemo(() => {
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const shipping = lines.length && subtotal < FREE_FROM ? SHIPPING : 0;
    return {
      lines, add, subtotal, shipping, total: subtotal + shipping, count: lines.reduce((s, l) => s + l.qty, 0), freeFrom: FREE_FROM,
      setQty: (id, qty) => dispatch({ type: 'qty', id, qty }),
      remove: (id) => dispatch({ type: 'remove', id }),
      clear: () => dispatch({ type: 'clear' }),
    };
  }, [lines, add]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
