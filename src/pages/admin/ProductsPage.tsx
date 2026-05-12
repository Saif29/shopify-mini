import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Plus, AlertCircle, X } from 'lucide-react'
import { useGetProductsQuery, useDeleteProductMutation } from '@/services/productService'
import Skeleton from '@/components/ui/Skeleton'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import Pagination from '@/components/ui/Pagination'
import { usePagination } from '@/hooks/usePagination'
import { getErrorMessage } from '@/utils/error'
import type { Product } from '@/types'

const PAGE_SIZE = 10

function ProductRowSkeleton() {
  return (
    <tr className="border-b border-gray-100 dark:border-slate-700">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </td>
      <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
      <td className="px-4 py-3"><Skeleton className="h-4 w-14" /></td>
      <td className="px-4 py-3"><Skeleton className="h-5 w-16 rounded-full" /></td>
      <td className="px-4 py-3"><Skeleton className="h-4 w-10" /></td>
      <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
    </tr>
  )
}

function StatsBar({ products }: { products: Product[] }) {
  const active = products.filter((p) => p.status === 'active').length
  return (
    <div className="grid grid-cols-3 gap-4 mb-6">
      {[
        { label: 'Total Products', value: products.length, accent: '' },
        { label: 'Active', value: active, accent: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Inactive', value: products.length - active, accent: 'text-gray-500 dark:text-slate-400' },
      ].map(({ label, value, accent }) => (
        <div key={label} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-gray-500 dark:text-slate-400">{label}</p>
          <p className={`mt-1 text-2xl font-semibold ${accent || 'text-gray-900 dark:text-slate-100'}`}>{value}</p>
        </div>
      ))}
    </div>
  )
}

interface ProductRowProps {
  product: Product
  onDeleteClick: (product: Product) => void
  fromUrl: string
}

function ProductRow({ product, onDeleteClick, fromUrl }: ProductRowProps) {
  const enabledVariants = product.variants.filter((v) => v.enabled).length
  const lowestPrice = product.variants.reduce(
    (min, v) => Math.min(min, v.priceOverride ?? product.basePrice),
    product.basePrice
  )

  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50 dark:border-slate-700 dark:hover:bg-slate-700/30 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src={product.images[0] ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(product.title)}&size=40&background=6366f1&color=fff`}
            alt={product.title}
            className="h-10 w-10 rounded-lg object-cover shrink-0 bg-gray-100 dark:bg-slate-700"
          />
          <div>
            <p className="font-medium text-gray-900 dark:text-slate-100 text-sm leading-tight">{product.title}</p>
            <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5 line-clamp-1 max-w-xs">{product.description}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600 dark:text-slate-400">{product.category}</td>
      <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-slate-100">${lowestPrice.toFixed(2)}</td>
      <td className="px-4 py-3">
        <Badge variant={product.status === 'active' ? 'active' : 'inactive'}>{product.status}</Badge>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600 dark:text-slate-400">
        {enabledVariants} <span className="text-gray-400 dark:text-slate-500">/ {product.variants.length}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          <Link
            to={`/admin/products/${product.id}/edit`}
            state={{ from: fromUrl }}
            className="rounded-md px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-900/30 transition-colors"
          >
            Edit
          </Link>
          <Link
            to={`/admin/products/${product.id}/variants`}
            state={{ from: fromUrl }}
            className="rounded-md px-2.5 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
          >
            Variants
          </Link>
          <button
            onClick={() => onDeleteClick(product)}
            className="rounded-md px-2.5 py-1 text-xs font-medium text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
            aria-label={`Delete ${product.title}`}
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  )
}

export default function ProductsPage() {
  const location = useLocation()
  const fromUrl = location.pathname + location.search
  const { data: products, isLoading, error: loadError, refetch } = useGetProductsQuery()
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation()
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null)
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null)

  const { page, setPage, totalPages, paginatedItems } = usePagination(products ?? [], PAGE_SIZE)

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return
    try {
      await deleteProduct(pendingDelete.id).unwrap()
      setDeleteErrorMessage(null)
    } catch (e) {
      setDeleteErrorMessage(getErrorMessage(e, 'Failed to delete product.'))
    } finally {
      setPendingDelete(null)
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Products</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Manage your product catalogue</p>
        </div>
        <Link to="/admin/products/new" state={{ from: fromUrl }}>
          <Button>
            <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            New Product
          </Button>
        </Link>
      </div>

      {!isLoading && !loadError && products && <StatsBar products={products} />}

      {deleteErrorMessage && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{deleteErrorMessage}</span>
          <button
            type="button"
            onClick={() => setDeleteErrorMessage(null)}
            aria-label="Dismiss error"
            className="rounded p-0.5 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800 overflow-hidden">
        {loadError ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="rounded-full bg-red-100 p-3 dark:bg-red-900/20 mb-4">
              <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-gray-900 dark:text-slate-100">Failed to load products</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{getErrorMessage(loadError, 'Unable to reach the server.')}</p>
            <Button variant="secondary" className="mt-4" onClick={refetch}>Try again</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left" aria-label="Products table">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-700">
                  {['Product', 'Category', 'Price', 'Status', 'Variants', 'Actions'].map((col) => (
                    <th key={col} className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading && !products
                  ? Array.from({ length: 5 }).map((_, i) => <ProductRowSkeleton key={i} />)
                  : products?.length === 0
                  ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-20 text-center text-sm text-gray-400 dark:text-slate-500">
                        No products yet.{' '}
                        <Link to="/admin/products/new" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                          Create your first product
                        </Link>
                      </td>
                    </tr>
                  )
                  : paginatedItems.map((product) => (
                    <ProductRow key={product.id} product={product} onDeleteClick={setPendingDelete} fromUrl={fromUrl} />
                  ))
                }
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!isLoading && !loadError && (
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal
        isOpen={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        title={`Delete "${pendingDelete?.title}"?`}
        description="This will permanently remove the product and all its variants. This action cannot be undone."
        confirmLabel="Delete Product"
        onConfirm={handleDeleteConfirm}
        isLoading={isDeleting}
        variant="danger"
      />
    </div>
  )
}
