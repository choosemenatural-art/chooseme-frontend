"use client";

import { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

export interface CartItem {
  id: string;
  name: string;
  image: string;
  price: number;
  currency: string;
  size?: string;
  quantity: number;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: CartItem) => void;
  updateQuantity: (id: string, qty: number, size?: string) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  cartCount: number;
  /** Remember an item a signed-out shopper tried to add, so it can be added after sign-in. */
  savePendingItem: (item: CartItem) => void;
  /** Call right after sign-in: loads the account cart and adds any pending item. Returns true if an item was added. */
  syncCartAfterSignIn: () => Promise<boolean>;
}

const PENDING_KEY = "chooseme_pending_cart_item";
const PENDING_MAX_AGE_MS = 30 * 60 * 1000; // ignore items older than 30 minutes

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const getApiUrl = () => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, "") : 'http://localhost:5000';
    return `${baseUrl}/api/v1`;
  };

  const getToken = () => {
    if (typeof window !== "undefined") {
      const userStr = localStorage.getItem("chooseme_user");
      if (userStr) {
        return JSON.parse(userStr).token;
      }
    }
    return null;
  };

  const loadCart = async () => {
      const token = getToken();
      if (token) {
        try {
          const res = await axios.get(`${getApiUrl()}/cart`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data.success && res.data.data?.items) {
            const items = res.data.data.items.map((item: any) => {
              // Extract from variant
              const variant = item.product.variants?.find((v: any) => v.volume === item.size) || item.product.variants?.[0];
              
              return {
                id: item.product._id,
                name: item.product.name,
                image: item.product.images?.[0] || '',
                price: variant?.price || 0,
                currency: '₹',
                size: variant?.volume || item.size,
                quantity: item.quantity
              };
            });
            setCartItems(items);
            localStorage.setItem("chooseme_cart", JSON.stringify(items));
          }
        } catch (err) {
          console.error("Failed to fetch cart from backend", err);
          const localCart = localStorage.getItem("chooseme_cart");
          if (localCart) setCartItems(JSON.parse(localCart));
        }
      } else {
        const localCart = localStorage.getItem("chooseme_cart");
        if (localCart) setCartItems(JSON.parse(localCart));
      }
      setIsLoaded(true);
  };

  useEffect(() => {
    loadCart();
  }, []);

  const addToCart = async (item: CartItem) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.id === item.id && i.size === item.size);
      let newCart;
      if (existing) {
        const newQty = existing.quantity + item.quantity;
        newCart = prev.map(i => (i.id === item.id && i.size === item.size) ? { ...i, quantity: newQty } : i);
      } else {
        newCart = [...prev, item];
      }
      localStorage.setItem("chooseme_cart", JSON.stringify(newCart));
      return newCart;
    });

    const token = getToken();
    if (token) {
      try {
        await axios.post(`${getApiUrl()}/cart`, {
          productId: item.id,
          quantity: item.quantity,
          size: item.size
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.error("Failed to add to backend cart", err);
      }
    }
  };

  const updateQuantity = async (id: string, qty: number, size?: string) => {
    if (qty < 1) return;
    setCartItems(prev => {
      const existing = prev.find(i => i.id === id && i.size === size);
      const validQty = qty;
      const newCart = prev.map(i => (i.id === id && i.size === size) ? { ...i, quantity: validQty } : i);
      localStorage.setItem("chooseme_cart", JSON.stringify(newCart));
      return newCart;
    });

    const token = getToken();
    if (token) {
      try {
        await axios.put(`${getApiUrl()}/cart/item`, {
          productId: id,
          quantity: qty
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.error("Failed to update backend cart", err);
      }
    }
  };

  const removeItem = async (id: string) => {
    setCartItems(prev => {
      const newCart = prev.filter(i => i.id !== id);
      localStorage.setItem("chooseme_cart", JSON.stringify(newCart));
      return newCart;
    });

    const token = getToken();
    if (token) {
      try {
        await axios.delete(`${getApiUrl()}/cart/item`, {
          headers: { Authorization: `Bearer ${token}` },
          data: { productId: id }
        });
      } catch (err) {
        console.error("Failed to remove from backend cart", err);
      }
    }
  };

  const clearCart = async () => {
    setCartItems([]);
    localStorage.removeItem("chooseme_cart");

    const token = getToken();
    if (token) {
      try {
        await axios.delete(`${getApiUrl()}/cart`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.error("Failed to clear backend cart", err);
      }
    }
  };

  const savePendingItem = (item: CartItem) => {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ item, savedAt: Date.now() }));
  };

  const syncCartAfterSignIn = async () => {
    await loadCart();
    const raw = localStorage.getItem(PENDING_KEY);
    localStorage.removeItem(PENDING_KEY);
    if (!raw) return false;
    try {
      const { item, savedAt } = JSON.parse(raw);
      if (!item || Date.now() - savedAt > PENDING_MAX_AGE_MS) return false;
      await addToCart(item);
      return true;
    } catch {
      return false;
    }
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cartItems, addToCart, updateQuantity, removeItem, clearCart, cartCount, savePendingItem, syncCartAfterSignIn }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
