import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.ts';
import { Cart } from '../types/index.ts';
import { useAuth } from './AuthContext.tsx';

interface CartContextValue {
  cart: Cart | null;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, packageId: string, quantity?: number) => Promise<Cart>;
  updateQuantity: (packageId: string, quantity: number) => Promise<Cart>;
  removeItem: (packageId: string) => Promise<Cart>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ cart: Cart }>('/api/cart');
      setCart(data.cart);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    refreshCart();
  }, [authLoading, refreshCart, user?.id]);

  const addToCart = async (productId: string, packageId: string, quantity = 1) => {
    const data = await apiRequest<{ cart: Cart }>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, packageId, quantity }),
    });
    setCart(data.cart);
    return data.cart;
  };

  const updateQuantity = async (packageId: string, quantity: number) => {
    const data = await apiRequest<{ cart: Cart }>('/api/cart/items', {
      method: 'PUT',
      body: JSON.stringify({ packageId, quantity }),
    });
    setCart(data.cart);
    return data.cart;
  };

  const removeItem = async (packageId: string) => {
    const data = await apiRequest<{ cart: Cart }>(`/api/cart/items/${encodeURIComponent(packageId)}`, {
      method: 'DELETE',
    });
    setCart(data.cart);
    return data.cart;
  };

  const clearCart = async () => {
    const data = await apiRequest<{ cart: Cart }>('/api/cart', { method: 'DELETE' });
    setCart(data.cart);
  };

  return (
    <CartContext.Provider
      value={{ cart, loading, refreshCart, addToCart, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
