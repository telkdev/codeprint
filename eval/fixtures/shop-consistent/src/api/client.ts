import type { Address, CartLine, Product } from '@/types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init)
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  return response.json() as Promise<T>
}

export function listProducts(query: string) {
  return request<Product[]>(`/products?q=${encodeURIComponent(query)}`)
}

export function submitOrder(lines: CartLine[], address: Address) {
  return request<{ id: string }>('/orders', { method: 'POST', body: JSON.stringify({ lines, address }) })
}
