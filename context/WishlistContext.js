"use client";

import { createContext, useContext, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";

const WishlistContext = createContext(null);
const STORAGE_KEY = "kt_customer_wishlist";

export function WishlistProvider({ children }) {
  const { user, isAuthenticated, requireSignIn } = useAuth();
  const storageKey = isAuthenticated && user?.id ? `${STORAGE_KEY}:${user.id}` : null;
  const [wishlist, setWishlist] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setWishlist([]);
    setLoaded(null);
    if (!storageKey) return;
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(stored)) setWishlist(stored);
    } catch {}
    setLoaded(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (storageKey && loaded === storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(wishlist));
      } catch (e) {}
    }
  }, [wishlist, loaded, storageKey]);

  const isInWishlist = (productId) => {
    return isAuthenticated && loaded === storageKey && wishlist.some((item) => item.id === productId || item.slug === productId);
  };

  const addToWishlist = (product) => {
    if (!requireSignIn() || loaded !== storageKey) return false;
    if (!isInWishlist(product.id)) {
      setWishlist((prev) => [
        ...prev,
        {
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          mrp: product.mrp,
          brand: product.brand,
          category: product.category,
          color: product.color,
          imageUrl: product.imageUrl,
          discount: product.discount,
        },
      ]);
    }
  };

  const removeFromWishlist = (productId) => {
    setWishlist((prev) => prev.filter((item) => item.id !== productId && item.slug !== productId));
  };

  const toggleWishlist = (product) => {
    if (!requireSignIn() || loaded !== storageKey) return false;
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  const clearWishlist = () => {
    setWishlist([]);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist: isAuthenticated && loaded === storageKey ? wishlist : [],
        count: isAuthenticated && loaded === storageKey ? wishlist.length : 0,
        isInWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
