import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { CartItem, Product } from '@/types'
import { generateId } from '@/utils/id'

interface CartState {
  items: CartItem[]
}

const loadFromStorage = (): CartItem[] => {
  try {
    const raw = localStorage.getItem('cart')
    return raw ? (JSON.parse(raw) as CartItem[]) : []
  } catch {
    return []
  }
}

export const saveToStorage = (items: CartItem[]) => {
  localStorage.setItem('cart', JSON.stringify(items))
}

const initialState: CartState = { items: loadFromStorage() }

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<{ product: Product; variantId: string; quantity: number; cartId?: string }>) {
      const { product, variantId, quantity, cartId } = action.payload
      const variant = product.variants.find((v) => v.id === variantId)
      if (!variant || !variant.enabled) return

      const existing = state.items.find((i) => i.variantId === variantId)
      const currentQty = existing?.quantity ?? 0
      const newQty = Math.min(currentQty + quantity, variant.stock)

      if (existing) {
        existing.quantity = newQty
      } else {
        state.items.push({
          id: cartId ?? generateId('cart'),
          productId: product.id,
          variantId,
          quantity: newQty,
        })
      }
      saveToStorage(state.items)
    },
    setItems(state, action: PayloadAction<CartItem[]>) {
      state.items = action.payload
      saveToStorage(state.items)
    },
    removeFromCart(state, action: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.id !== action.payload)
      saveToStorage(state.items)
    },
    updateQuantity(state, action: PayloadAction<{ id: string; quantity: number; maxStock: number }>) {
      const { id, quantity, maxStock } = action.payload
      const item = state.items.find((i) => i.id === id)
      if (!item) return
      if (quantity <= 0) {
        state.items = state.items.filter((i) => i.id !== id)
      } else {
        item.quantity = Math.min(quantity, maxStock)
      }
      saveToStorage(state.items)
    },
    clearCart(state) {
      state.items = []
      saveToStorage([])
    },
    replaceItemId(state, action: PayloadAction<{ oldId: string; newId: string }>) {
      const { oldId, newId } = action.payload
      const item = state.items.find((i) => i.id === oldId)
      if (item) {
        item.id = newId
        saveToStorage(state.items)
      }
    },
  },
})

export const { addToCart, removeFromCart, updateQuantity, clearCart, setItems, replaceItemId } = cartSlice.actions
