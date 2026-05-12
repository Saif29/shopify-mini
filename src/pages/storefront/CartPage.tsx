import { Link } from 'react-router-dom'
import { ChevronLeft, ShoppingCart } from 'lucide-react'
import { useCart } from '@/hooks/useCart'
import { useGetProductsQuery } from '@/services/productService'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import type { CartItem, Product } from '@/types'

interface EnrichedItem {
  cartItem: CartItem
  product: Product
  variantLabel: string
  price: number
  stock: number
  image: string
}

function CartRow({ item, onRemove, onQtyChange }: {
  item: EnrichedItem
  onRemove: () => void
  onQtyChange: (qty: number) => void
}) {
  return (
    <div className="flex gap-4 py-4 border-b border-gray-100 dark:border-slate-700 last:border-0">
      <img
        src={item.image}
        alt={item.product.title}
        className="h-20 w-20 rounded-lg object-cover bg-gray-100 dark:bg-slate-700 shrink-0"
      />
      <div className="flex-1 min-w-0">
        <div className="flex justify-between gap-2">
          <div>
            <Link
              to={`/store/products/${item.product.id}`}
              className="font-medium text-sm text-gray-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              {item.product.title}
            </Link>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{item.variantLabel}</p>
          </div>
          <p className="font-semibold text-sm text-gray-900 dark:text-slate-100 shrink-0">
            ${(item.price * item.cartItem.quantity).toFixed(2)}
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden dark:border-slate-600">
            <button
              onClick={() => onQtyChange(item.cartItem.quantity - 1)}
              aria-label="Decrease quantity"
              className="px-2.5 py-1 text-gray-600 hover:bg-gray-50 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors text-sm"
            >
              −
            </button>
            <span className="w-8 text-center text-sm font-medium text-gray-900 dark:text-slate-100" aria-live="polite">
              {item.cartItem.quantity}
            </span>
            <button
              onClick={() => onQtyChange(item.cartItem.quantity + 1)}
              disabled={item.cartItem.quantity >= item.stock}
              aria-label="Increase quantity"
              className="px-2.5 py-1 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors text-sm"
            >
              +
            </button>
          </div>
          <button
            onClick={onRemove}
            className="text-xs text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  )
}

export default function CartPage() {
  const { items: cartItems, error, dismissError, remove, updateQty } = useCart()
  const { data: products, isLoading } = useGetProductsQuery()

  const enriched: EnrichedItem[] = cartItems.flatMap((cartItem) => {
    const product = products?.find((p) => p.id === cartItem.productId)
    if (!product) return []
    const variant = product.variants.find((v) => v.id === cartItem.variantId)
    if (!variant) return []
    const variantLabel = Object.entries(variant.options).map(([k, v]) => `${k}: ${v}`).join(', ')
    const price = variant.priceOverride ?? product.basePrice
    const image = product.images[0] ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(product.title)}&size=80&background=6366f1&color=fff`
    return [{ cartItem, product, variantLabel, price, stock: variant.stock, image }]
  })

  const subtotal = enriched.reduce((sum, item) => sum + item.price * item.cartItem.quantity, 0)

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-4 py-4">
            <Skeleton className="h-20 w-20 rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-8 w-24 mt-2" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6 flex items-center gap-3">
        <Link to="/store" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Continue shopping
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
          Cart {enriched.length > 0 && <span className="text-gray-400 dark:text-slate-500 font-normal text-base">({enriched.length} item{enriched.length !== 1 ? 's' : ''})</span>}
        </h1>
      </div>

      {error && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300" role="alert">
          <span>{error}</span>
          <button onClick={dismissError} className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-200" aria-label="Dismiss">×</button>
        </div>
      )}

      {enriched.length === 0 ? (
        <div className="py-20 text-center">
          <ShoppingCart className="h-12 w-12 mx-auto text-gray-300 dark:text-slate-600 mb-4" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-gray-500 dark:text-slate-400 mb-4">Your cart is empty</p>
          <Link to="/store">
            <Button>Start shopping</Button>
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800">
          <div className="px-5">
            {enriched.map((item) => (
              <CartRow
                key={item.cartItem.id}
                item={item}
                onRemove={() => remove(item.cartItem.id)}
                onQtyChange={(qty) => updateQty(item.cartItem.id, qty, item.stock)}
              />
            ))}
          </div>
          <div className="border-t border-gray-100 dark:border-slate-700 p-5">
            <div className="flex justify-between text-sm text-gray-600 dark:text-slate-400 mb-1">
              <span>Subtotal</span>
              <span className="font-semibold text-gray-900 dark:text-slate-100">${subtotal.toFixed(2)}</span>
            </div>
            <p className="text-xs text-gray-400 dark:text-slate-500 mb-4">Shipping and taxes calculated at checkout</p>
            <Button className="w-full" size="lg">
              Proceed to Checkout
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
