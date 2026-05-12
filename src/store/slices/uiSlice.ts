import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

interface UIState {
  darkMode: boolean
  cartOpen: boolean
  cartError: string | null
}

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
const stored = localStorage.getItem('darkMode')
const darkMode = stored !== null ? stored === 'true' : prefersDark

const initialState: UIState = {
  darkMode,
  cartOpen: false,
  cartError: null,
}

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleDarkMode(state) {
      state.darkMode = !state.darkMode
      localStorage.setItem('darkMode', String(state.darkMode))
    },
    setCartOpen(state, action: PayloadAction<boolean>) {
      state.cartOpen = action.payload
    },
    setCartError(state, action: PayloadAction<string | null>) {
      state.cartError = action.payload
    },
  },
})

export const { toggleDarkMode, setCartOpen, setCartError } = uiSlice.actions
