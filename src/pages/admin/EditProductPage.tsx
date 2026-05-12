import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useGetProductQuery, useUpdateProductMutation } from '@/services/productService'
import ProductForm from '@/components/admin/ProductForm'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import { getErrorMessage } from '@/utils/error'
import type { ProductFormValues } from '@/utils/schemas'

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/admin/products'
  const { data: product, isLoading, error: loadError } = useGetProductQuery(id!)
  const [updateProduct, { isLoading: isSaving, error: saveError }] = useUpdateProductMutation()

  const handleSubmit = async (data: ProductFormValues) => {
    try {
      await updateProduct({
        id: id!,
        data: {
          title: data.title,
          description: data.description,
          category: data.category,
          basePrice: data.basePrice,
          status: data.status,
          images: data.images.map((img) => img.url),
        },
      }).unwrap()
      navigate(backTo)
    } catch {
      // surfaced via the `saveError` field from the mutation
    }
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
          <Skeleton className="h-8 w-48" />
        ) : (
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
            {product?.title ?? 'Edit Product'}
          </h1>
        )}
        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Changes are saved immediately. Variants are managed separately.
        </p>
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-800 dark:bg-red-900/20">
          <p className="text-sm font-medium text-red-700 dark:text-red-400">
            {getErrorMessage(loadError, 'Product not found.')}
          </p>
          <Button variant="secondary" className="mt-3" onClick={() => navigate(backTo)}>
            Back to Products
          </Button>
        </div>
      )}

      {isLoading && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      )}

      {product && !isLoading && (
        <ProductForm
          defaultValues={{
            title: product.title,
            description: product.description,
            category: product.category,
            basePrice: product.basePrice,
            status: product.status,
            images: product.images.map((url) => ({ url })),
          }}
          onSubmit={handleSubmit}
          onCancel={() => navigate(backTo)}
          isLoading={isSaving}
          submitLabel="Save Changes"
          error={saveError ? getErrorMessage(saveError, 'Failed to save changes.') : undefined}
        />
      )}
    </div>
  )
}
