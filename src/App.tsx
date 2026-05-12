import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from '@/store'
import { useAppSelector } from '@/store/hooks'
import AdminLayout from '@/components/admin/AdminLayout'
import StorefrontLayout from '@/components/storefront/StorefrontLayout'

const ProductsPage      = lazy(() => import('@/pages/admin/ProductsPage'))
const NewProductPage    = lazy(() => import('@/pages/admin/NewProductPage'))
const EditProductPage   = lazy(() => import('@/pages/admin/EditProductPage'))
const VariantsPage      = lazy(() => import('@/pages/admin/VariantsPage'))
const StorePage         = lazy(() => import('@/pages/storefront/StorePage'))
const ProductDetailPage = lazy(() => import('@/pages/storefront/ProductDetailPage'))
const CartPage          = lazy(() => import('@/pages/storefront/CartPage'))

function DarkModeSync() {
  const darkMode = useAppSelector((s) => s.ui.darkMode)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])
  return null
}

function PageFallback() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" aria-label="Loading" />
    </div>
  )
}

function Lazy({ page }: { page: React.ReactNode }) {
  return <Suspense fallback={<PageFallback />}>{page}</Suspense>
}

function AppRoutes() {
  return (
    <>
      <DarkModeSync />
      <Routes>
        <Route path="/" element={<Navigate to="/store" replace />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/products" replace />} />
          <Route path="products" element={<Lazy page={<ProductsPage />} />} />
          <Route path="products/new" element={<Lazy page={<NewProductPage />} />} />
          <Route path="products/:id/edit" element={<Lazy page={<EditProductPage />} />} />
          <Route path="products/:id/variants" element={<Lazy page={<VariantsPage />} />} />
        </Route>

        <Route path="/store" element={<StorefrontLayout />}>
          <Route index element={<Lazy page={<StorePage />} />} />
          <Route path="products/:id" element={<Lazy page={<ProductDetailPage />} />} />
          <Route path="cart" element={<Lazy page={<CartPage />} />} />
        </Route>
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </Provider>
  )
}
