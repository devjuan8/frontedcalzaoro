import { createContext, useContext, useEffect, useState } from "react";

const FAVORITES_KEY = "calzaoro_favorites_v1";
const FavoritesContext = createContext();

function readStoredFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState(() => readStoredFavorites());

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // El navegador bloqueó el almacenamiento; los favoritos siguen en memoria.
    }
  }, [favorites]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== FAVORITES_KEY) return;
      try {
        const parsed = event.newValue ? JSON.parse(event.newValue) : [];
        setFavorites(Array.isArray(parsed) ? parsed : []);
      } catch {
        setFavorites([]);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleFavorite = (product) => {
    setFavorites((prev) =>
      prev.some((p) => p.id === product.id)
        ? prev.filter((p) => p.id !== product.id)
        : [...prev, product]
    );
  };

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  return useContext(FavoritesContext);
}