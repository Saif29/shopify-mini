import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useCreateProductMutation } from '@/services/productService'
import ProductForm from '@/components/admin/ProductForm'
import { getErrorMessage } from '@/utils/error'
import type { ProductFormValues } from '@/utils/schemas'

export default function NewProductPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/admin/products'
  const [createProduct, { isLoading, error }] = useCreateProductMutation()

  const handleSubmit = async (data: ProductFormValues) => {
    try {
      await createProduct({
        title: data.title,
        description: data.description,
        category: data.category,
        basePrice: data.basePrice,
        status: data.status,
        images: data.images.map((img) => img.url),
        variantTypes: [],
        variants: [],
      }).unwrap()
      navigate(backTo)
    } catch {
      // surfaced via the `error` field from the mutation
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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">New Product</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Fill in the details below. You can add variants after saving.
        </p>
      </div>

      <ProductForm
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
        isLoading={isLoading}
        submitLabel="Create Product"
        error={error ? getErrorMessage(error, 'Failed to create product.') : undefined}
      />
    </div>
  )
}
