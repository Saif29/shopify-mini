import type { CartItem } from '@/types'

const BASE = 'http://localhost:3001/cart'

export class CartRequestError extends Error {
  status?: number
  detail?: string
  constructor(message: string, status?: number, detail?: string) {
    super(message)
    this.name = 'CartRequestError'
    this.status = status
    this.detail = detail
  }
}

async function request(input: string, init?: RequestInit) {
  let response: Response
  try {
    response = await fetch(input, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    })
  } catch {
    throw new CartRequestError('Network error. Make sure JSON Server is running on port 3001.')
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new CartRequestError(
      detail || `Request failed with status ${response.status}.`,
      response.status,
      detail,
    )
  }
  return response
}

export const cartService = {
  async add(item: CartItem): Promise<CartItem> {
    const response = await request(BASE, { method: 'POST', body: JSON.stringify(item) })
    return (await response.json()) as CartItem
  },
  updateQuantity(id: string, quantity: number) {
    return request(`${BASE}/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) })
  },
  remove(id: string) {
    return request(`${BASE}/${id}`, { method: 'DELETE' })
  },
  clear(ids: string[]) {
    return Promise.all(ids.map((id) => cartService.remove(id)))
  },
}
