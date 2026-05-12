import { configureStore } from '@reduxjs/toolkit'
import { api } from '@/services/api'
import { cartSlice } from './slices/cartSlice'
import { uiSlice } from './slices/uiSlice'

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    cart: cartSlice.reducer,
    ui: uiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
