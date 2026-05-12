import { Outlet, Link, useNavigate } from 'react-router-dom'
import { Sun, Moon, ShoppingCart, ExternalLink } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { toggleDarkMode, setCartOpen } from '@/store/slices/uiSlice'

function CartIcon({ count }: { count: number }) {
  return (
    <div className="relative">
      <ShoppingCart className="h-6 w-6" aria-hidden="true" />
      {count > 0 && (
        <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-white text-[10px] font-bold dark:bg-indigo-500" aria-label={`${count} items in cart`}>
          {count > 9 ? '9+' : count}
        </span>
      )}
    </div>
  )
}

export default function StorefrontLayout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const darkMode = useAppSelector((s) => s.ui.darkMode)
  const cartCount = useAppSelector((s) =>
    s.cart.items.reduce((sum, item) => sum + item.quantity, 0)
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link to="/store" className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-slate-100">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white text-xs font-bold">S</span>
              MiniShop
            </Link>
            <div className="flex items-center gap-3">
              <Link to="/admin" className="hidden sm:inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors">
                Admin
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                onClick={() => dispatch(toggleDarkMode())}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
              </button>
              <button
                onClick={() => { dispatch(setCartOpen(true)); navigate('/store/cart') }}
                className="relative rounded-lg p-2 text-gray-700 hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                aria-label="Open cart"
              >
                <CartIcon count={cartCount} />
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  )
}
