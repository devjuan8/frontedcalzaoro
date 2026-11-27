import { createContext, useContext, useEffect, useState } from "react";

const CART_KEY = "calzaoro_cart_v1";
const CartContext = createContext();

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => readStoredCart());

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // El navegador bloqueó el almacenamiento; el carrito sigue en memoria.
    }
  }, [cart]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== CART_KEY) return;
      try {
        const parsed = event.newValue ? JSON.parse(event.newValue) : [];
        setCart(Array.isArray(parsed) ? parsed : []);
      } catch {
        setCart([]);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addToCart = (product) => {
    setCart((prev) => {
      // Si el producto tiene variante, la clave es _id + color + talla
      if (product.variante) {
        const exists = prev.some(
          (p) =>
            p._id === product._id &&
            p.variante &&
            p.variante.color === product.variante.color &&
            p.variante.talla === product.variante.talla
        );
        return exists ? prev : [...prev, product];
      } else {
        // Si no tiene variante, solo por _id
        const exists = prev.some((p) => p._id === product._id && !p.variante);
        return exists ? prev : [...prev, product];
      }
    });
  };

  // Recibe _id y opcional variante
  const removeFromCart = (id, variante) => {
    setCart((prev) =>
      prev.filter((p) => {
        if (variante && p.variante) {
          return !(
            p._id === id &&
            p.variante.color === variante.color &&
            p.variante.talla === variante.talla
          );
        } else {
          return p._id !== id;
        }
      })
    );
  };

  const clearCart = () => setCart([]);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}