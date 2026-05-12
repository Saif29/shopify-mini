import { useState, useMemo } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useGetProductQuery } from '@/services/productService'
import { useCart } from '@/hooks/useCart'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import type { Variant } from '@/types'

function StockIndicator({ stock }: { stock: number }) {
  if (stock === 0) return <span className="text-sm text-red-600 dark:text-red-400 font-medium">Out of stock</span>
  if (stock <= 5) return <span className="text-sm text-amber-600 dark:text-amber-400 font-medium">Only {stock} left</span>
  return <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">In stock ({stock} available)</span>
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/store'
  const { data: product, isLoading, isError } = useGetProductQuery(id!)
  const { items: cartItems, error: cartError, dismissError, add } = useCart()

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({})
  const [qty, setQty] = useState(1)
  const [addedFeedback, setAddedFeedback] = useState(false)

  const selectedVariant: Variant | null = useMemo(() => {
    if (!product) return null
    const optionKeys = Object.keys(selectedOptions)
    if (optionKeys.length !== product.variantTypes.length) return null
    return product.variants.find((v) =>
      v.enabled && optionKeys.every((k) => v.options[k] === selectedOptions[k])
    ) ?? null
  }, [product, selectedOptions])

  const isOptionAvailable = (typeName: string, value: string): boolean => {
    if (!product) return false
    const testOptions = { ...selectedOptions, [typeName]: value }
    return product.variants.some((v) => {
      if (!v.enabled || v.stock === 0) return false
      return Object.entries(testOptions).every(([k, val]) => v.options[k] === val)
    })
  }

  const effectivePrice = selectedVariant?.priceOverride ?? product?.basePrice ?? 0

  const cartQtyForVariant = selectedVariant
    ? (cartItems.find((i) => i.variantId === selectedVariant.id)?.quantity ?? 0)
    : 0

  const maxQty = selectedVariant
    ? Math.max(0, selectedVariant.stock - cartQtyForVariant)
    : 0

  const handleAddToCart = async () => {
    if (!product || !selectedVariant || qty < 1 || qty > maxQty) return
    await add(product, selectedVariant.id, qty)
    setAddedFeedback(true)
    setTimeout(() => setAddedFeedback(false), 2000)
  }

  if (isError) {
    return (
      <div className="py-20 text-center">
        <p className="text-gray-500 dark:text-slate-400">Product not found.</p>
        <Link to={backTo} className="mt-3 inline-block text-indigo-600 dark:text-indigo-400 hover:underline text-sm">
          Back to shop
        </Link>
      </div>
    )
  }

  return (
    <div>
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors mb-6"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Back to shop
      </Link>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          {isLoading ? (
            <Skeleton className="aspect-square w-full rounded-xl" />
          ) : (
            <div className="overflow-hidden rounded-xl bg-gray-100 dark:bg-slate-700 aspect-square">
              <img
                src={product!.images[0] ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(product!.title)}&size=600&background=6366f1&color=fff`}
                alt={product!.title}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="space-y-5">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-6 w-1/4 mt-4" />
              <Skeleton className="h-24 w-full mt-4" />
            </div>
          ) : (
            <>
              <div>
                <p className="text-sm text-gray-400 dark:text-slate-500 mb-1">{product!.category}</p>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">{product!.title}</h1>
                <div className="mt-2 flex items-center gap-3">
                  <span className="text-2xl font-bold text-gray-900 dark:text-slate-100">
                    ${effectivePrice.toFixed(2)}
                  </span>
                  {selectedVariant?.priceOverride && (
                    <span className="text-sm text-gray-400 line-through dark:text-slate-500">
                      ${product!.basePrice.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm text-gray-600 dark:text-slate-400 leading-relaxed">
                {product!.description}
              </p>

              {product!.variantTypes.map((vt) => (
                <div key={vt.id}>
                  <p className="text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
                    {vt.name}
                    {selectedOptions[vt.name] && (
                      <span className="ml-2 font-normal text-gray-500 dark:text-slate-400">
                        {selectedOptions[vt.name]}
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={`Select ${vt.name}`}>
                    {vt.values.map((value) => {
                      const available = isOptionAvailable(vt.name, value)
                      const selected = selectedOptions[vt.name] === value
                      return (
                        <button
                          key={value}
                          onClick={() => setSelectedOptions((prev) => ({ ...prev, [vt.name]: value }))}
                          disabled={!available}
                          aria-pressed={selected}
                          className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                            selected
                              ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
                              : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {value}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}

              {selectedVariant && (
                <div className="flex items-center gap-2">
                  <StockIndicator stock={selectedVariant.stock} />
                  {selectedVariant.sku && (
                    <span className="text-xs text-gray-400 dark:text-slate-500 font-mono">SKU: {selectedVariant.sku}</span>
                  )}
                </div>
              )}

              {product!.variantTypes.length > 0 && !selectedVariant && (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  Select {product!.variantTypes.map((vt) => vt.name).join(' and ')} to add to cart
                </p>
              )}

              {cartError && (
                <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300" role="alert">
                  <span>{cartError}</span>
                  <button onClick={dismissError} className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-200" aria-label="Dismiss">×</button>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden dark:border-slate-600">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    aria-label="Decrease quantity"
                    className="px-3 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
                  >
                    −
                  </button>
                  <span className="w-10 text-center text-sm font-medium text-gray-900 dark:text-slate-100" aria-live="polite" aria-label={`Quantity: ${qty}`}>
                    {qty}
                  </span>
                  <button
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    disabled={!selectedVariant || qty >= maxQty}
                    aria-label="Increase quantity"
                    className="px-3 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
                  >
                    +
                  </button>
                </div>
                <Button
                  className="flex-1"
                  onClick={handleAddToCart}
                  disabled={!selectedVariant || maxQty === 0}
                >
                  {addedFeedback
                    ? '✓ Added to cart'
                    : selectedVariant?.stock === 0
                    ? 'Out of stock'
                    : 'Add to cart'}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
