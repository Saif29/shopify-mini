export interface VariantType {
  id: string
  name: string
  values: string[]
}

export interface VariantOptions {
  [key: string]: string
}

export interface Variant {
  id: string
  sku: string
  options: VariantOptions
  stock: number
  priceOverride: number | null
  enabled: boolean
}

export type ProductStatus = 'active' | 'inactive'

export interface Product {
  id: string
  title: string
  description: string
  category: string
  basePrice: number
  status: ProductStatus
  images: string[]
  variantTypes: VariantType[]
  variants: Variant[]
}

export interface CartItem {
  id: string
  productId: string
  variantId: string
  quantity: number
}

export interface CartItemEnriched extends CartItem {
  product: Product
  variant: Variant
}
