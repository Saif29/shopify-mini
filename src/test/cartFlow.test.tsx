import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { cartSlice } from '@/store/slices/cartSlice'
import { uiSlice } from '@/store/slices/uiSlice'
import { api } from '@/services/api'
import { productApi } from '@/services/productService'
import CartPage from '@/pages/storefront/CartPage'
import type { Product } from '@/types'

const mockProduct: Product = {
  id: 'prod_test',
  title: 'Test Tee',
  description: 'A test product',
  category: 'Clothing',
  basePrice: 25,
  status: 'active',
  images: [],
  variantTypes: [{ id: 'vt_1', name: 'Size', values: ['M'] }],
  variants: [
    {
      id: 'var_1',
      sku: 'TEST-M',
      options: { Size: 'M' },
      stock: 10,
      priceOverride: null,
      enabled: true,
    },
  ],
}

function makeStore(cartItems: typeof cartSlice.getInitialState extends () => infer T ? (T extends { items: infer I } ? I : never) : never = []) {
  const store = configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      cart: cartSlice.reducer,
      ui: uiSlice.reducer,
    },
    preloadedState: { cart: { items: cartItems as never } },
    middleware: (getDefault) => getDefault().concat(api.middleware),
  })
  return store
}

async function seedProducts(store: ReturnType<typeof makeStore>, products: Product[]) {
  store.dispatch(productApi.util.upsertQueryData('getProducts', undefined, products))
}

function renderCart(store: ReturnType<typeof makeStore>) {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/store/cart']}>
        <Routes>
          <Route path="/store/cart" element={<CartPage />} />
          <Route path="/store" element={<div>Store</div>} />
          <Route path="/store/products/:id" element={<div>Product</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  )
}

describe('Cart page', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 200 }))))
  })

  it('shows empty state when cart has no items', async () => {
    const store = makeStore()
    await seedProducts(store, [])
    renderCart(store)
    await waitFor(() => {
      expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: /start shopping/i })).toBeInTheDocument()
  })

  it('renders cart items when products are loaded', async () => {
    const store = makeStore([{ id: 'ci_1', productId: 'prod_test', variantId: 'var_1', quantity: 2 }] as never)
    await seedProducts(store, [mockProduct])
    renderCart(store)
    await waitFor(() => {
      expect(screen.getByText('Test Tee')).toBeInTheDocument()
    })
  })

  it('removes item when remove button is clicked', async () => {
    const store = makeStore([{ id: 'ci_1', productId: 'prod_test', variantId: 'var_1', quantity: 1 }] as never)
    await seedProducts(store, [mockProduct])
    renderCart(store)

    await waitFor(() => screen.getByText(/remove/i))
    fireEvent.click(screen.getByText(/remove/i))
    expect(store.getState().cart.items).toHaveLength(0)
  })

  it('rolls back removal and surfaces an error when the API fails', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('Network down'))))
    const store = makeStore([{ id: 'ci_1', productId: 'prod_test', variantId: 'var_1', quantity: 1 }] as never)
    await seedProducts(store, [mockProduct])
    renderCart(store)

    await waitFor(() => screen.getByText(/remove/i))
    fireEvent.click(screen.getByText(/remove/i))
    expect(store.getState().cart.items).toHaveLength(0)

    await waitFor(() => {
      expect(store.getState().cart.items).toHaveLength(1)
    })
    expect(store.getState().ui.cartError).toMatch(/network error/i)
  })
})

describe('cartSlice', () => {
  it('adds item to cart', () => {
    const store = makeStore()
    store.dispatch(cartSlice.actions.addToCart({ product: mockProduct, variantId: 'var_1', quantity: 1 }))
    expect(store.getState().cart.items).toHaveLength(1)
    expect(store.getState().cart.items[0].quantity).toBe(1)
  })

  it('increments quantity for existing variant', () => {
    const store = makeStore()
    store.dispatch(cartSlice.actions.addToCart({ product: mockProduct, variantId: 'var_1', quantity: 1 }))
    store.dispatch(cartSlice.actions.addToCart({ product: mockProduct, variantId: 'var_1', quantity: 2 }))
    expect(store.getState().cart.items).toHaveLength(1)
    expect(store.getState().cart.items[0].quantity).toBe(3)
  })

  it('caps quantity at stock level', () => {
    const store = makeStore()
    store.dispatch(cartSlice.actions.addToCart({ product: mockProduct, variantId: 'var_1', quantity: 99 }))
    expect(store.getState().cart.items[0].quantity).toBe(10)
  })

  it('removes item from cart', () => {
    const store = makeStore()
    store.dispatch(cartSlice.actions.addToCart({ product: mockProduct, variantId: 'var_1', quantity: 1 }))
    const id = store.getState().cart.items[0].id
    store.dispatch(cartSlice.actions.removeFromCart(id))
    expect(store.getState().cart.items).toHaveLength(0)
  })

  it('clears cart', () => {
    const store = makeStore()
    store.dispatch(cartSlice.actions.addToCart({ product: mockProduct, variantId: 'var_1', quantity: 2 }))
    store.dispatch(cartSlice.actions.clearCart())
    expect(store.getState().cart.items).toHaveLength(0)
  })

  it('does not add disabled variants', () => {
    const productWithDisabled: Product = {
      ...mockProduct,
      variants: [{ ...mockProduct.variants[0], enabled: false }],
    }
    const store = makeStore()
    store.dispatch(cartSlice.actions.addToCart({ product: productWithDisabled, variantId: 'var_1', quantity: 1 }))
    expect(store.getState().cart.items).toHaveLength(0)
  })

  it('updates quantity respecting stock ceiling', () => {
    const store = makeStore()
    store.dispatch(cartSlice.actions.addToCart({ product: mockProduct, variantId: 'var_1', quantity: 3 }))
    const id = store.getState().cart.items[0].id
    store.dispatch(cartSlice.actions.updateQuantity({ id, quantity: 20, maxStock: 10 }))
    expect(store.getState().cart.items[0].quantity).toBe(10)
  })
})
