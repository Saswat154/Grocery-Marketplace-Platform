import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ store_id: null, items: [], subtotal: 0 });
  const [selectedStore, setSelectedStore] = useState(() => {
    const saved = localStorage.getItem('freshmart_store');
    return saved ? JSON.parse(saved) : null;
  });

  const fetchCart = async () => {
    if (!user || user.role !== 'customer') {
      setCart({ store_id: null, items: [], subtotal: 0 });
      return;
    }
    try {
      const res = await api.get('/cart');
      setCart(res.data.cart);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchCart();
  }, [user]);

  const selectStore = (store) => {
    setSelectedStore(store);
    localStorage.setItem('freshmart_store', JSON.stringify(store));
  };

  const addToCart = async (store_product_id, quantity = 1) => {
    await api.post('/cart/items', { store_product_id, quantity });
    await fetchCart();
  };

  const updateQuantity = async (itemId, quantity) => {
    await api.put(`/cart/items/${itemId}`, { quantity });
    await fetchCart();
  };

  const removeItem = async (itemId) => {
    await api.delete(`/cart/items/${itemId}`);
    await fetchCart();
  };

  const clearCart = async () => {
    await api.delete('/cart/clear');
    await fetchCart();
  };

  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        selectedStore,
        selectStore,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
