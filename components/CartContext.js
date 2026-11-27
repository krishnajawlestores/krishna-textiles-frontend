"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { calculateUnitPrice } from "@/lib/pricing";

import { useAuth } from "@/context/AuthContext";

const CartContext = createContext(null);
const STORAGE_KEY = "krishna-textiles-cart";

export function CartProvider({ children }) {
  const { user, isAuthenticated, requireSignIn } = useAuth();
  const storageKey = isAuthenticated && user?.id ? `${STORAGE_KEY}:${user.id}` : null;
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    setItems([]);
    setLoaded(null);
    if (!storageKey) return;
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(stored)) setItems(stored);
    } catch {}
    setLoaded(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (storageKey && loaded === storageKey) {
      try {
        // Strip base64 image data before persisting to localStorage —
        // base64 images can be 10-100KB each and quickly exceed the 5MB localStorage limit.
        // HTTP/HTTPS image URLs are kept; base64 data URIs are cleared (they'll fall back to
        // the icon placeholder on next page load, which is acceptable).
        const persistable = items.map((item) => ({
          ...item,
          imageUrl:
            item.imageUrl && !item.imageUrl.startsWith("data:")
              ? item.imageUrl
              : "",
        }));
        localStorage.setItem(storageKey, JSON.stringify(persistable));
      } catch (e) {
        // localStorage full or unavailable — silently ignore
      }
    }
  }, [items, loaded, storageKey]);

  function addToCart(product, size, qty = 1, openDrawer = true, customUnitPrice = null, color = null, itemImageUrl = null) {
    if (!requireSignIn() || loaded !== storageKey) return false;
    const rawCategory = product.category?.slug || product.categoryId || product.category || "";

    // Check if product has size-specific variants
    let variantPrice = null;
    let variantMrp = null;
    let variantStock = null;
    if (Array.isArray(product.sizeVariants) && product.sizeVariants.length > 0 && size) {
      const foundV = product.sizeVariants.find((v) => String(v.size) === String(size));
      if (foundV) {
        variantPrice = Number(foundV.price);
        if (foundV.mrp) variantMrp = Number(foundV.mrp);
        if (foundV.stock !== undefined) variantStock = Number(foundV.stock);
      }
    }

    const basePrice =
      customUnitPrice !== null
        ? Number(customUnitPrice)
        : variantPrice !== null
        ? variantPrice
        : Number(product.price) || 0;
    const itemMrp = variantMrp !== null ? variantMrp : Number(product.mrp) || basePrice;
    const itemStock = variantStock !== null ? variantStock : Number(product.stock) || 0;

    const finalUnitPrice =
      customUnitPrice !== null
        ? Number(customUnitPrice)
        : calculateUnitPrice(basePrice, qty, rawCategory);
    const itemColor = color || product.color || null;
    // Use the explicitly passed image (e.g. color-specific photo), else fall back to product default
    const resolvedImageUrl = itemImageUrl || product.imageUrl || (product.images && product.images[0]) || "";

    setItems((prev) => {
      const key = `${product.id}-${size}${itemColor ? `-${itemColor}` : ""}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        const newQty = existing.qty + qty;
        const newPrice = calculateUnitPrice(
          existing.basePrice || basePrice,
          newQty,
          rawCategory
        );
        return prev.map((i) =>
          i.key === key ? { ...i, qty: newQty, price: newPrice } : i
        );
      }
      return [
        ...prev,
        {
          key,
          id: product.id,
          name: product.name,
          brand: product.brand,
          basePrice,
          price: finalUnitPrice,
          mrp: itemMrp,
          imageUrl: resolvedImageUrl,
          color: itemColor,
          category: product.category,
          categorySlug: rawCategory,
          stock: itemStock,
          size,
          qty,
        },
      ];
    });

    if (openDrawer) {
      setIsCartOpen(true);
    }
    return true;
  }

  function updateQty(key, qty) {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.key !== key)
        : prev.map((i) => {
            if (i.key !== key) return i;
            const updatedPrice = calculateUnitPrice(
              i.basePrice || i.price,
              qty,
              i.categorySlug || i.category
            );
            return { ...i, qty, price: updatedPrice };
          })
    );
  }

  function removeFromCart(key) {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }

  function clearCart() {
    setItems([]);
  }

  // Convenience: add product with its first size (used by quick-add buttons)
  function addItem(product, qty = 1, openDrawer = true) {
    const size = product.sizes?.[0] || "Free Size";
    return addToCart(product, size, qty, openDrawer);
  }

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);
  const toggleCart = () => setIsCartOpen((v) => !v);

  const count = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.price, 0);
  const mrpTotal = items.reduce((sum, i) => sum + i.qty * i.mrp, 0);

  return (
    <CartContext.Provider
      value={{
        items: isAuthenticated && loaded === storageKey ? items : [],
        addToCart,
        addItem,
        updateQty,
        removeFromCart,
        clearCart,
        count: isAuthenticated && loaded === storageKey ? count : 0,
        subtotal: isAuthenticated && loaded === storageKey ? subtotal : 0,
        mrpTotal: isAuthenticated && loaded === storageKey ? mrpTotal : 0,
        isCartOpen: isAuthenticated && isCartOpen,
        openCart,
        closeCart,
        toggleCart,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
