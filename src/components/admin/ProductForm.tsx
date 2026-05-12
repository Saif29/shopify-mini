import { useRef } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Check, AlertCircle, Upload } from 'lucide-react'
import { productSchema, type ProductFormValues } from '@/utils/schemas'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import Button from '@/components/ui/Button'

declare global {
  interface Window {
    cloudinary?: {
      openUploadWidget: (options: Record<string, unknown>, callback: (error: unknown, result: { event: string; info: { secure_url: string } }) => void) => void
    }
  }
}

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
const CLOUDINARY_ENABLED = Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET)

const MAX_LOCAL_IMAGE_BYTES = 2 * 1024 * 1024

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

const CATEGORIES = [
  'Clothing',
  'Footwear',
  'Accessories',
  'Electronics',
  'Home & Living',
  'Sports',
  'Beauty',
  'Books',
]

interface ProductFormProps {
  defaultValues?: Partial<ProductFormValues>
  onSubmit: (data: ProductFormValues) => void
  isLoading: boolean
  submitLabel: string
  error?: string
  onCancel: () => void
}

export default function ProductForm({
  defaultValues,
  onSubmit,
  isLoading,
  submitLabel,
  error,
  onCancel,
}: ProductFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      status: 'active' as const,
      images: [] as { url: string }[],
      ...defaultValues,
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'images' })
  const status = watch('status')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const openCloudinaryWidget = () => {
    window.cloudinary?.openUploadWidget(
      {
        cloudName: CLOUDINARY_CLOUD_NAME,
        uploadPreset: CLOUDINARY_UPLOAD_PRESET,
        sources: ['local', 'url', 'camera'],
        multiple: true,
        cropping: false,
        resourceType: 'image',
      },
      (error, result) => {
        if (!error && result.event === 'success') {
          append({ url: result.info.secure_url })
        }
      }
    )
  }

  const handleLocalFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    for (const file of files) {
      if (file.size > MAX_LOCAL_IMAGE_BYTES) continue
      const dataUrl = await readFileAsDataUrl(file)
      append({ url: dataUrl })
    }
  }

  const handleUploadClick = () => {
    if (CLOUDINARY_ENABLED) {
      openCloudinaryWidget()
    } else {
      fileInputRef.current?.click()
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit as never)} noValidate>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-4">
              Basic Information
            </h2>
            <div className="space-y-4">
              <Input
                label="Title"
                required
                placeholder="e.g. Classic Cotton T-Shirt"
                error={errors.title?.message}
                {...register('title')}
              />
              <Textarea
                label="Description"
                required
                rows={4}
                placeholder="Describe the product in detail..."
                error={errors.description?.message}
                {...register('description')}
              />
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="category"
                    className="text-sm font-medium text-gray-700 dark:text-slate-300"
                  >
                    Category
                    <span className="ml-1 text-red-500" aria-hidden="true">*</span>
                  </label>
                  <select
                    id="category"
                    aria-invalid={!!errors.category}
                    className={`rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 transition-colors appearance-none ${
                      errors.category
                        ? 'border-red-400 dark:border-red-500'
                        : 'border-gray-300 dark:border-slate-600'
                    }`}
                    {...register('category')}
                  >
                    <option value="">Select category…</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  {errors.category && (
                    <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                      {errors.category.message}
                    </p>
                  )}
                </div>
                <Input
                  label="Base Price"
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  error={errors.basePrice?.message}
                  {...register('basePrice', { valueAsNumber: true })}
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-4">
              Images
            </h2>
            <Button
              type="button"
              variant="secondary"
              onClick={handleUploadClick}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload Images
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleLocalFiles}
            />
            {!CLOUDINARY_ENABLED && (
              <p className="mt-2 text-xs text-gray-400 dark:text-slate-500">
                Cloudinary not configured — images will be stored locally as data URLs (max 2 MB each).
              </p>
            )}

            {fields.length > 0 ? (
              <ul className="mt-3 space-y-2" aria-label="Added images">
                {fields.map((field, index) => (
                  <li
                    key={field.id}
                    className="flex items-center gap-3 rounded-lg border border-gray-100 p-2 dark:border-slate-700"
                  >
                    <img
                      src={field.url}
                      alt={`Product image ${index + 1}`}
                      className="h-12 w-12 rounded-md object-cover bg-gray-100 dark:bg-slate-700 shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          `https://ui-avatars.com/api/?name=IMG&size=48&background=e5e7eb&color=9ca3af`
                      }}
                    />
                    <span className="flex-1 text-xs text-gray-500 dark:text-slate-400 truncate">
                      {field.url}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Remove image ${index + 1}`}
                      className="rounded p-1 text-gray-400 hover:text-red-500 dark:text-slate-500 dark:hover:text-red-400 transition-colors"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-gray-400 dark:text-slate-500">
                No images added. Products without images will show a generated placeholder.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-4">
              Status
            </h2>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <div
                  role="radiogroup"
                  aria-label="Product status"
                  className="flex flex-col gap-2"
                >
                  {(['active', 'inactive'] as const).map((s) => (
                    <label
                      key={s}
                      className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                        field.value === s
                          ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-900/20'
                          : 'border-gray-200 hover:border-gray-300 dark:border-slate-600 dark:hover:border-slate-500'
                      }`}
                    >
                      <input
                        type="radio"
                        value={s}
                        checked={field.value === s}
                        onChange={() => field.onChange(s)}
                        className="sr-only"
                      />
                      <span
                        className={`h-2 w-2 rounded-full ${
                          s === 'active' ? 'bg-emerald-500' : 'bg-gray-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium capitalize text-gray-700 dark:text-slate-300">
                        {s}
                      </span>
                      {field.value === s && (
                        <Check className="ml-auto h-4 w-4 text-indigo-500 dark:text-indigo-400" strokeWidth={2.5} aria-hidden="true" />
                      )}
                    </label>
                  ))}
                </div>
              )}
            />
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs text-gray-500 dark:text-slate-400 mb-1">Status preview</p>
            <p className="text-sm font-medium text-gray-900 dark:text-slate-100 capitalize">
              {status === 'active' ? '✓ Visible in storefront' : '✗ Hidden from storefront'}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      <div className="mt-6 flex items-center justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" loading={isLoading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
