import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../services/api'
import { useAuth } from './AuthContext'

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [categories, setCategories] = useState([])
  const [cart, setCart] = useState({
    items: [],
    item_count: 0,
    total_mrp: '0.00',
    subtotal: '0.00',
    product_discount: '0.00',
    delivery_charge: '0.00',
    free_delivery_threshold: '499.00',
    amount_for_free_delivery: '499.00',
    final_total: '0.00',
  })
  const [wishlist, setWishlist] = useState([])
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev.slice(-3), { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3400)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const fetchCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/categories/')
      setCategories(data)
    } catch {
      // silent
    }
  }, [])

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({
        items: [],
        item_count: 0,
        total_mrp: '0.00',
        subtotal: '0.00',
        product_discount: '0.00',
        delivery_charge: '0.00',
        free_delivery_threshold: '499.00',
        amount_for_free_delivery: '499.00',
        final_total: '0.00',
      })
      return
    }
    try {
      const { data } = await api.get('/cart/')
      setCart(data)
    } catch {
      // silent
    }
  }, [isAuthenticated])

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([])
      return
    }
    try {
      const { data } = await api.get('/wishlist/')
      setWishlist(data)
    } catch {
      // silent
    }
  }, [isAuthenticated])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  useEffect(() => {
    fetchCart()
    fetchWishlist()
  }, [fetchCart, fetchWishlist])

  const addToCart = async (productId, quantity = 1, selectedSize = '', selectedColor = '') => {
    if (!isAuthenticated) {
      addToast('Please sign in to add items to your cart.', 'info')
      return { ok: false, needsAuth: true }
    }
    try {
      const { data } = await api.post('/cart/add/', {
        product_id: productId,
        quantity,
        selected_size: selectedSize,
        selected_color: selectedColor,
      })
      setCart(data.cart)
      addToast(data.message || 'Added to cart!')
      return { ok: true }
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not add to cart.'), 'error')
      return { ok: false }
    }
  }

  const updateCartItem = async (itemId, quantity) => {
    try {
      const { data } = await api.patch(`/cart/items/${itemId}/`, { quantity })
      setCart(data.cart)
      if (quantity <= 0) addToast('Removed from cart.', 'info')
      return { ok: true }
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not update cart.'), 'error')
      return { ok: false }
    }
  }

  const removeCartItem = async (itemId) => {
    try {
      const { data } = await api.delete(`/cart/items/${itemId}/`)
      setCart(data.cart)
      addToast('Removed from cart.', 'info')
      return { ok: true }
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not remove item.'), 'error')
      return { ok: false }
    }
  }

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      addToast('Please sign in to save items to your wishlist.', 'info')
      return { ok: false, needsAuth: true }
    }
    try {
      const { data } = await api.post('/wishlist/toggle/', { product_id: productId })
      await fetchWishlist()
      addToast(data.message, data.wishlisted ? 'success' : 'info')
      return { ok: true, wishlisted: data.wishlisted }
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not update wishlist.'), 'error')
      return { ok: false }
    }
  }

  const moveWishlistToCart = async (productId) => {
    try {
      const { data } = await api.post(`/wishlist/${productId}/move-to-cart/`)
      setCart(data.cart)
      setWishlist((prev) => prev.filter((w) => w.product.id !== productId))
      addToast(data.message || 'Moved to cart!')
      return { ok: true }
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not move to cart.'), 'error')
      return { ok: false }
    }
  }

  const isWishlisted = useCallback(
    (productId) => wishlist.some((w) => w.product?.id === productId),
    [wishlist]
  )

  return (
    <StoreContext.Provider
      value={{
        categories,
        cart,
        wishlist,
        toasts,
        addToast,
        removeToast,
        fetchCategories,
        fetchCart,
        fetchWishlist,
        addToCart,
        updateCartItem,
        removeCartItem,
        toggleWishlist,
        moveWishlistToCart,
        isWishlisted,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
