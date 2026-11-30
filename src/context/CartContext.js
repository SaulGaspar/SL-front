import { createContext, useContext, useState, useEffect } from "react";
import { cartItemKey, groupCartItems } from "../utils/cartGrouping";

const CartContext = createContext();
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const [cart, setCart] = useState(()=>{
    try{return groupCartItems(JSON.parse(localStorage.getItem("cart")||"[]"));}catch{return [];}
  });
  const [showMiniCart, setShowMiniCart] = useState(false);

  useEffect(() => {
    try{localStorage.setItem("cart",JSON.stringify(cart));}catch{ /* El carrito sigue disponible en memoria. */ }
  }, [cart]);

  function saveCart(newCart) {
    setCart(groupCartItems(newCart));
  }

  function addToCart(item) {
    setCart(current=>groupCartItems([...current,item]));
    setShowMiniCart(true);
  }

  function updateQty(item, newQty) {
    if (newQty <= 0) return removeItem(item);
    if(!Number.isSafeInteger(Number(newQty)))return;
    const key=cartItemKey(item);
    setCart(current=>current.map(p=>(key!=null?cartItemKey(p)===key:p===item)?{...p,qty:Number(newQty),...('cantidad' in p?{cantidad:Number(newQty)}:{})}:p));
  }

  function removeItem(item) {
    const key=cartItemKey(item);
    setCart(current=>current.filter(p=>key!=null?cartItemKey(p)!==key:p!==item));
  }

  // Vacía el carrito completo — usado después de completar un pago
  function clearCart() {
    saveCart([]);
  }

  function toggleMiniCart() {
    setShowMiniCart((prev) => !prev);
  }

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        updateQty,
        removeItem,
        clearCart,
        showMiniCart,
        toggleMiniCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
