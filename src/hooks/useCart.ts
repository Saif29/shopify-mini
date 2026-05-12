import { useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  addToCart as addToCartAction,
  removeFromCart as removeFromCartAction,
  updateQuantity as updateQuantityAction,
  clearCart as clearCartAction,
  setItems,
} from '@/store/slices/cartSlice'
import { setCartError } from '@/store/slices/uiSlice'
import { cartService } from '@/services/cartService'
import { generateId } from '@/utils/id'
import { getErrorMessage } from '@/utils/error'
import type { Product } from '@/types'

export function useCart() {
  const dispatch = useAppDispatch()
  const items = useAppSelector((s) => s.cart.items)
  const error = useAppSelector((s) => s.ui.cartError)

  const dismissError = useCallback(() => dispatch(setCartError(null)), [dispatch])

  const add = useCallback(
    async (product: Product, variantId: string, quantity: number) => {
      const variant = product.variants.find((v) => v.id === variantId)
      if (!variant?.enabled) return

      const snapshot = items
      const existing = items.find((i) => i.variantId === variantId)
      const newQty = Math.min((existing?.quantity ?? 0) + quantity, variant.stock)
      const cartId = existing?.id ?? generateId('cart')

      dispatch(addToCartAction({ product, variantId, quantity, cartId }))
      dispatch(setCartError(null))

      try {
        if (existing) {
          await cartService.updateQuantity(existing.id, newQty)
        } else {
          await cartService.add({ id: cartId, productId: product.id, variantId, quantity: newQty })
        }
      } catch (e) {
        dispatch(setItems(snapshot))
        dispatch(setCartError(getErrorMessage(e, "Couldn't sync with cart server. Your change was reverted.")))
      }
    },
    [items, dispatch]
  )

  const remove = useCallback(
    async (id: string) => {
      const snapshot = items
      dispatch(removeFromCartAction(id))
      dispatch(setCartError(null))
      try {
        await cartService.remove(id)
      } catch (e) {
        dispatch(setItems(snapshot))
        dispatch(setCartError(getErrorMessage(e, "Couldn't remove item. Restored.")))
      }
    },
    [items, dispatch]
  )

  const updateQty = useCallback(
    async (id: string, quantity: number, maxStock: number) => {
      const snapshot = items
      dispatch(updateQuantityAction({ id, quantity, maxStock }))
      dispatch(setCartError(null))
      try {
        if (quantity <= 0) {
          await cartService.remove(id)
        } else {
          await cartService.updateQuantity(id, Math.min(quantity, maxStock))
        }
      } catch (e) {
        dispatch(setItems(snapshot))
        dispatch(setCartError(getErrorMessage(e, "Couldn't update quantity. Reverted.")))
      }
    },
    [items, dispatch]
  )

  const clear = useCallback(async () => {
    const snapshot = items
    const ids = items.map((i) => i.id)
    dispatch(clearCartAction())
    dispatch(setCartError(null))
    try {
      await cartService.clear(ids)
    } catch (e) {
      dispatch(setItems(snapshot))
      dispatch(setCartError(getErrorMessage(e, "Couldn't clear cart. Restored.")))
    }
  }, [items, dispatch])

  return { items, error, dismissError, add, remove, updateQty, clear }
}
