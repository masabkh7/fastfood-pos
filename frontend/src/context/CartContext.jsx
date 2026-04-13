import React, { createContext, useContext, useState, useCallback } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [tableNumber, setTableNumber] = useState('');

  const addToCart = useCallback((item) => {
    setCart(prev => {
      const existing = prev.find(i => i.menuItemId === (item.menuItemId || item.id));
      if (existing) {
        return prev.map(i =>
          i.menuItemId === (item.menuItemId || item.id)
            ? { ...i, quantity: i.quantity + 1, totalPrice: (i.quantity + 1) * i.unitPrice }
            : i
        );
      }
      return [...prev, {
        menuItemId: item.id,
        name: item.name,
        unitPrice: item.price,
        quantity: 1,
        totalPrice: item.price,
        image: item.image
      }];
    });
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart(prev => prev.filter(i => i.menuItemId !== id));
  }, []);

  const updateQty = useCallback((id, qty) => {
    if (qty <= 0) {
      removeFromCart(id);
      return;
    }
    setCart(prev => prev.map(i =>
      i.menuItemId === id ? { ...i, quantity: qty, totalPrice: qty * i.unitPrice } : i
    ));
  }, [removeFromCart]);

  const clearCart = useCallback(() => setCart([]), []);

  const subtotal = cart.reduce((s, i) => s + i.totalPrice, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQty, clearCart, subtotal, tableNumber, setTableNumber }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
