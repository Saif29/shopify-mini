import { useMemo, useCallback } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Search, AlertCircle } from 'lucide-react'
import { useGetProductsQuery } from '@/services/productService'
import Skeleton from '@/components/ui/Skeleton'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Pagination from '@/components/ui/Pagination'
import { usePagination } from '@/hooks/usePagination'
import type { Product } from '@/types'

const PAGE_SIZE = 12

const CATEGORIES = ['All', 'Clothing', 'Footwear', 'Accessories', 'Electronics', 'Home & Living', 'Sports']

function ProductCardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden dark:border-slate-700 dark:bg-slate-800">
      <Skeleton className="h-56 w-full rounded-none" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-4 w-1/3 mt-3" />
      </div>
    </div>
  )
}

function ProductCard({ product, fromUrl }: { product: Product; fromUrl: string }) {
  const minPrice = product.variants.reduce(
    (min, v) => (v.enabled ? Math.min(min, v.priceOverride ?? product.basePrice) : min),
    product.basePrice
  )
  const inStock = product.variants.some((v) => v.enabled && v.stock > 0)
  const enabledCount = product.variants.filter((v) => v.enabled).length

  return (
    <Link
      to={`/store/products/${product.id}`}
      state={{ from: fromUrl }}
      className="group rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow dark:border-slate-700 dark:bg-slate-800 flex flex-col"
      aria-label={`View ${product.title}`}
    >
      <div className="relative overflow-hidden bg-gray-100 dark:bg-slate-700">
        <img
          src={product.images[0] ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(product.title)}&size=400&background=6366f1&color=fff`}
          alt={product.title}
          className="h-56 w-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {!inStock && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-800">Out of Stock</span>
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <p className="text-xs text-gray-400 dark:text-slate-500 mb-1">{product.category}</p>
        <h3 className="font-semibold text-gray-900 dark:text-slate-100 text-sm leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
          {product.title}
        </h3>
        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400 line-clamp-2 flex-1">
          {product.description}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <div>
            <span className="text-base font-bold text-gray-900 dark:text-slate-100">
              ${minPrice.toFixed(2)}
            </span>
            {enabledCount > 1 && (
              <span className="ml-1 text-xs text-gray-400 dark:text-slate-500">
                · {enabledCount} options
              </span>
            )}
          </div>
          <Badge variant={inStock ? 'active' : 'inactive'}>
            {inStock ? 'In stock' : 'Sold out'}
          </Badge>
        </div>
      </div>
    </Link>
  )
}

export default function StorePage() {
  const { data: products, isLoading, isError, refetch } = useGetProductsQuery()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const search = searchParams.get('search') ?? ''
  const category = searchParams.get('category') ?? 'All'

  const updateParam = useCallback(
    (key: string, value: string, defaultValue: string) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          if (value === defaultValue || value === '') params.delete(key)
          else params.set(key, value)
          params.delete('page')
          return params
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const setSearch = (value: string) => updateParam('search', value, '')
  const setCategory = (value: string) => updateParam('category', value, 'All')

  const activeProducts = useMemo(
    () => products?.filter((p) => p.status === 'active') ?? [],
    [products]
  )

  const filtered = useMemo(() => {
    return activeProducts.filter((p: Product) => {
      const matchesSearch =
        search === '' ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = category === 'All' || p.category === category
      return matchesSearch && matchesCategory
    })
  }, [activeProducts, search, category])

  const { page, setPage, totalPages, paginatedItems } = usePagination(filtered, PAGE_SIZE)
  const fromUrl = location.pathname + location.search

  const availableCategories = useMemo(() => {
    const cats = new Set(activeProducts.map((p) => p.category))
    return ['All', ...CATEGORIES.slice(1).filter((c) => cats.has(c)), ...Array.from(cats).filter((c) => !CATEGORIES.includes(c))]
  }, [activeProducts])

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Shop</h1>
        <p className="mt-1 text-gray-500 dark:text-slate-400">
          {!isLoading && !isError && `${filtered.length} product${filtered.length !== 1 ? 's' : ''}`}
          {!isLoading && !isError && totalPages > 1 && ` · page ${page} of ${totalPages}`}
        </p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {availableCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                category === cat
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-indigo-300 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300 dark:hover:border-indigo-500'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {isError && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="rounded-full bg-red-100 p-3 dark:bg-red-900/20 mb-4">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-gray-900 dark:text-slate-100">Failed to load products</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Make sure JSON Server is running on port 3001</p>
          <Button variant="secondary" className="mt-4" onClick={refetch}>Try again</Button>
        </div>
      )}

      {!isError && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : filtered.length === 0
              ? (
                <div className="col-span-full py-20 text-center">
                  <p className="text-gray-400 dark:text-slate-500 text-sm">
                    No products match your search.{' '}
                    <button onClick={() => { setSearch(''); setCategory('All') }} className="text-indigo-600 dark:text-indigo-400 hover:underline">
                      Clear filters
                    </button>
                  </p>
                </div>
              )
              : paginatedItems.map((product) => <ProductCard key={product.id} product={product} fromUrl={fromUrl} />)
            }
          </div>
          {!isLoading && <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        </>
      )}
    </div>
  )
}
