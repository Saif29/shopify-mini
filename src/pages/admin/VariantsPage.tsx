import { useState, useCallback } from 'react'
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import { X, Trash2, ChevronLeft, AlertCircle } from 'lucide-react'
import { useGetProductQuery, useUpdateProductMutation } from '@/services/productService'
import { mergeVariants } from '@/utils/variants'
import { generateId } from '@/utils/id'
import { getErrorMessage } from '@/utils/error'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import type { Variant, VariantType } from '@/types'

function TagInput({
  values,
  onChange,
}: {
  values: string[]
  onChange: (values: string[]) => void
}) {
  const [input, setInput] = useState('')

  const add = () => {
    const trimmed = input.trim()
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed])
    }
    setInput('')
  }

  const remove = (v: string) => onChange(values.filter((x) => x !== v))

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add()
            }
          }}
          placeholder="Add value, press Enter"
          className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white dark:bg-slate-800 dark:border-slate-600 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400"
        />
        <Button type="button" variant="secondary" size="sm" onClick={add} disabled={!input.trim()}>
          Add
        </Button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
            >
              {v}
              <button
                type="button"
                onClick={() => remove(v)}
                aria-label={`Remove ${v}`}
                className="ml-0.5 rounded-full p-0.5 hover:bg-indigo-100 dark:hover:bg-indigo-800 transition-colors"
              >
                <X className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

interface VariantRowProps {
  variant: Variant
  basePrice: number
  onChange: (updated: Variant) => void
}

function VariantRow({ variant, basePrice, onChange }: VariantRowProps) {
  const effectivePrice = variant.priceOverride ?? basePrice

  return (
    <tr className={`border-b border-gray-100 dark:border-slate-700 transition-colors ${!variant.enabled ? 'opacity-50' : ''}`}>
      <td className="px-4 py-2.5">
        <div className="flex flex-wrap gap-1">
          {Object.entries(variant.options).map(([k, v]) => (
            <span key={k} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600 dark:bg-slate-700 dark:text-slate-300">
              {k}: <strong>{v}</strong>
            </span>
          ))}
        </div>
      </td>
      <td className="px-4 py-2.5">
        <input
          value={variant.sku}
          onChange={(e) => onChange({ ...variant, sku: e.target.value })}
          aria-label="SKU"
          className="w-full rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-mono dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </td>
      <td className="px-4 py-2.5">
        <input
          type="number"
          min="0"
          value={variant.stock}
          onChange={(e) => onChange({ ...variant, stock: Math.max(0, Number(e.target.value)) })}
          aria-label="Stock quantity"
          className="w-20 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-center dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-400 dark:text-slate-500">$</span>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder={effectivePrice.toFixed(2)}
            value={variant.priceOverride ?? ''}
            onChange={(e) => {
              const val = e.target.value
              onChange({ ...variant, priceOverride: val === '' ? null : Number(val) })
            }}
            aria-label="Price override"
            className="w-24 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        {variant.priceOverride !== null && (
          <p className="mt-0.5 text-xs text-indigo-500 dark:text-indigo-400">
            Override (base: ${basePrice.toFixed(2)})
          </p>
        )}
      </td>
      <td className="px-4 py-2.5 text-center">
        <button
          type="button"
          role="switch"
          aria-checked={variant.enabled}
          aria-label={variant.enabled ? 'Disable variant' : 'Enable variant'}
          onClick={() => onChange({ ...variant, enabled: !variant.enabled })}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 ${
            variant.enabled ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-gray-200 dark:bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
              variant.enabled ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
      </td>
    </tr>
  )
}

export default function VariantsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/admin/products'
  const { data: product, isLoading, error: loadError } = useGetProductQuery(id!)
  const [updateProduct, { isLoading: isSaving, error: saveError }] = useUpdateProductMutation()

  const [variantTypes, setVariantTypes] = useState<VariantType[] | null>(null)
  const [variants, setVariants] = useState<Variant[] | null>(null)

  const currentTypes = variantTypes ?? product?.variantTypes ?? []
  const currentVariants = variants ?? product?.variants ?? []

  const regenVariants = useCallback(
    (newTypes: VariantType[]) => {
      const base = variants ?? product?.variants ?? []
      setVariantTypes(newTypes)
      setVariants(mergeVariants(newTypes, base))
    },
    [variants, product?.variants]
  )

  const addVariantType = () => {
    const newType: VariantType = { id: generateId('vt'), name: '', values: [] }
    regenVariants([...currentTypes, newType])
  }

  const updateVariantType = (id: string, updates: Partial<VariantType>) => {
    const updated = currentTypes.map((vt) => (vt.id === id ? { ...vt, ...updates } : vt))
    regenVariants(updated)
  }

  const removeVariantType = (id: string) => {
    regenVariants(currentTypes.filter((vt) => vt.id !== id))
  }

  const updateVariant = (updated: Variant) => {
    setVariants(currentVariants.map((v) => (v.id === updated.id ? updated : v)))
  }

  const handleSave = async () => {
    try {
      await updateProduct({
        id: id!,
        data: { variantTypes: currentTypes, variants: currentVariants },
      }).unwrap()
      navigate(backTo)
    } catch {
      // surfaced via the `saveError` field from the mutation
    }
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-900/20">
        <p className="text-sm font-medium text-red-700 dark:text-red-400">
          {getErrorMessage(loadError, 'Product not found.')}
        </p>
        <Button variant="secondary" className="mt-3" onClick={() => navigate(backTo)}>
          Back to Products
        </Button>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors mb-4"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Products
        </Link>
        {isLoading ? (
          <Skeleton className="h-8 w-64" />
        ) : (
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
              {product?.title} — Variants
            </h1>
            <Badge variant={product?.status === 'active' ? 'active' : 'inactive'}>
              {product?.status}
            </Badge>
          </div>
        )}
        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Define variant types and values. Combinations are generated automatically.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                Variant Types
              </h2>
              <Button size="sm" variant="secondary" onClick={addVariantType}>
                + Add Type
              </Button>
            </div>

            {currentTypes.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-slate-500 py-4 text-center">
                No variant types defined. This product has no variants.
              </p>
            ) : (
              <div className="space-y-4">
                {currentTypes.map((vt) => (
                  <div
                    key={vt.id}
                    className="rounded-lg border border-gray-100 p-4 dark:border-slate-700"
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className="flex-1">
                        <label className="text-xs font-medium text-gray-500 dark:text-slate-400 mb-1 block">
                          Type name
                        </label>
                        <input
                          value={vt.name}
                          onChange={(e) => updateVariantType(vt.id, { name: e.target.value })}
                          placeholder="e.g. Size, Color, Material"
                          className="w-full max-w-xs rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white dark:bg-slate-800 dark:border-slate-600 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVariantType(vt.id)}
                        aria-label={`Remove ${vt.name || 'variant type'}`}
                        className="mt-5 rounded-md p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-500 dark:text-slate-400 mb-1 block">
                        Values
                      </label>
                      <TagInput
                        values={vt.values}
                        onChange={(values) => updateVariantType(vt.id, { values })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {currentVariants.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                  Generated Combinations
                  <span className="ml-2 text-gray-400 dark:text-slate-500 font-normal">
                    ({currentVariants.filter((v) => v.enabled).length} of {currentVariants.length} enabled)
                  </span>
                </h2>
                <p className="text-xs text-gray-400 dark:text-slate-500">
                  Existing SKUs and stock are preserved when variant types change
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left" aria-label="Variant combinations table">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-slate-700">
                      {['Options', 'SKU', 'Stock', 'Price Override', 'Enabled'].map((col) => (
                        <th key={col} className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentVariants.map((variant) => (
                      <VariantRow
                        key={variant.id}
                        variant={variant}
                        basePrice={product?.basePrice ?? 0}
                        onChange={updateVariant}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {saveError && (
            <div
              role="alert"
              className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {getErrorMessage(saveError, 'Failed to save variants.')}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => navigate(backTo)}>
              Cancel
            </Button>
            <Button onClick={handleSave} loading={isSaving}>
              Save Variants
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
