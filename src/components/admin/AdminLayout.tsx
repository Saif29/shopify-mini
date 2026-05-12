import { NavLink, Outlet, Link } from 'react-router-dom'
import { Sun, Moon, ExternalLink } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { toggleDarkMode } from '@/store/slices/uiSlice'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
    isActive
      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400'
      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700/50'
  }`

export default function AdminLayout() {
  const dispatch = useAppDispatch()
  const darkMode = useAppSelector((s) => s.ui.darkMode)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-6">
              <Link
                to="/admin/products"
                className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-slate-100"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white text-xs font-bold">
                  S
                </span>
                ShopAdmin
              </Link>
              <nav className="hidden md:flex items-center gap-1" aria-label="Admin navigation">
                <NavLink to="/admin/products" className={navLinkClass}>
                  Products
                </NavLink>
              </nav>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/store"
                className="hidden sm:inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
              >
                View Store
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                onClick={() => dispatch(toggleDarkMode())}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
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
